"""Workflow execution engine."""
import asyncio
import time
import traceback
from datetime import datetime
from typing import Dict, Any, Optional
from uuid import UUID
from sqlalchemy.orm import Session

from models.instance import WorkflowInstance, InstanceStatus
from models.log import ExecutionLog, LogLevel
from engine.actions import action_registry
from engine.image_recognition import image_recognition


class WorkflowExecutor:
    """Executes workflow instances by interpreting node graph."""

    def __init__(self, db: Session):
        self.db = db
        self.running = False
        self.current_instance: Optional[WorkflowInstance] = None
        self.variables: Dict[str, Any] = {}

    def execute(self, instance: WorkflowInstance, nodes: list, edges: list):
        """Execute a workflow instance synchronously."""
        self.current_instance = instance
        self.running = True
        self.variables = dict(instance.variables or {})

        # Update instance status
        instance.status = InstanceStatus.RUNNING.value
        instance.started_at = datetime.utcnow()
        self.db.commit()

        self._log(instance.id, "info", "Workflow execution started", node_id="system")

        try:
            # Build adjacency map from edges
            edge_map = self._build_edge_map(edges)
            node_map = {n["id"]: n for n in nodes}

            # Find start node
            start_node = self._find_start_node(nodes)
            if not start_node:
                raise Exception("No start node found in workflow")

            # Execute from start node
            current_node_id = start_node["id"]
            executed_count = 0

            while current_node_id and self.running:
                node = node_map.get(current_node_id)
                if not node:
                    break

                # Update progress
                instance.current_node_id = current_node_id
                executed_count += 1
                instance.progress = min(
                    int((executed_count / max(len(nodes), 1)) * 100), 100
                )
                self.db.commit()

                # Execute the node
                node_type = node.get("type", "")
                node_data = node.get("data", {})
                node_label = node_data.get("label", node_type)

                self._log(
                    instance.id, "info",
                    f"Executing node: {node_label}",
                    node_id=current_node_id,
                    node_name=node_label,
                    action_type=node_type
                )

                if node_type == "end":
                    break

                # Execute action for this node
                if node_type not in ("start", "end"):
                    result = self._execute_node(node)
                    if not result.get("success", False):
                        error_msg = result.get("error", "Node execution failed")
                        self._log(
                            instance.id, "error",
                            f"Node failed: {error_msg}",
                            node_id=current_node_id,
                            node_name=node_label,
                            action_type=node_type,
                            details=result
                        )

                        # Check if should continue on error
                        if not node_data.get("continueOnError", False):
                            raise Exception(error_msg)

                # Determine next node
                current_node_id = self._get_next_node(
                    current_node_id, edge_map, node_map
                )

            # Completed successfully
            instance.status = InstanceStatus.COMPLETED.value
            instance.progress = 100
            instance.finished_at = datetime.utcnow()
            instance.result = {"variables": self.variables}
            self.db.commit()

            self._log(instance.id, "info", "Workflow execution completed", node_id="system")

        except Exception as e:
            instance.status = InstanceStatus.FAILED.value
            instance.error_message = str(e)
            instance.finished_at = datetime.utcnow()
            self.db.commit()

            self._log(
                instance.id, "error",
                f"Workflow execution failed: {str(e)}",
                node_id="system",
                details={"traceback": traceback.format_exc()}
            )

        finally:
            self.running = False

    def stop(self):
        """Stop the current execution."""
        self.running = False
        if self.current_instance:
            self.current_instance.status = InstanceStatus.CANCELLED.value
            self.current_instance.finished_at = datetime.utcnow()
            self.db.commit()

    def _execute_node(self, node: Dict) -> Dict:
        """Execute a single node and return result."""
        node_type = node.get("type", "")
        data = node.get("data", {})
        params = dict(data.get("params", {}))

        # Replace variable references in params
        for key, value in params.items():
            if isinstance(value, str) and value.startswith("${") and value.endswith("}"):
                var_name = value[2:-1]
                params[key] = self.variables.get(var_name, value)

        start_time = time.time()

        try:
            # Map node types to action types
            action_map = {
                "click": "click",
                "doubleClick": "double_click",
                "rightClick": "right_click",
                "typeText": "type_text",
                "hotkey": "hotkey",
                "wait": "wait",
                "screenshot": "screenshot",
                "openApp": "open_app",
                "openUrl": "open_url",
                "mouseMove": "mouse_move",
                "scroll": "scroll",
                "imageClick": "image_click",
                "imageWait": "image_wait",
                "condition": "condition",
                "loop": "loop",
                "relativeClick": "relative_click",
                "relativeDoubleClick": "relative_double_click",
                "relativeRightClick": "relative_right_click",
                "relativeInput": "relative_input",
            }

            action_type = action_map.get(node_type, node_type)

            # Special handling for condition and loop
            if action_type == "condition":
                return self._handle_condition(data)
            elif action_type == "loop":
                return self._handle_loop(data)

            result = action_registry.execute(action_type, params)
            result["duration_ms"] = int((time.time() - start_time) * 1000)

            # Store output variable if configured
            output_var = data.get("outputVariable")
            if output_var and result.get("success"):
                self.variables[output_var] = result

            return result

        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "duration_ms": int((time.time() - start_time) * 1000)
            }

    def _handle_condition(self, data: Dict) -> Dict:
        """Handle a condition node - evaluation stored for routing."""
        condition = data.get("params", {}).get("condition", "")
        try:
            # Simple expression evaluation with variables
            result = eval(condition, {"__builtins__": {}}, self.variables)
            self.variables["_condition_result"] = bool(result)
            return {"success": True, "condition_result": bool(result)}
        except Exception as e:
            return {"success": False, "error": f"Condition eval failed: {str(e)}"}

    def _handle_loop(self, data: Dict) -> Dict:
        """Handle loop - managed via counter variable."""
        params = data.get("params", {})
        count = int(params.get("count", 1))
        counter_var = params.get("counterVariable", "_loop_counter")

        current = self.variables.get(counter_var, 0)
        self.variables[counter_var] = current + 1

        return {
            "success": True,
            "iteration": current + 1,
            "total": count,
            "continue": current + 1 < count
        }

    def _build_edge_map(self, edges: list) -> Dict:
        """Build a mapping from source node to target nodes."""
        edge_map = {}
        for edge in edges:
            source = edge.get("source", "")
            target = edge.get("target", "")
            label = edge.get("label", "")
            source_handle = edge.get("sourceHandle", "")

            if source not in edge_map:
                edge_map[source] = []
            edge_map[source].append({
                "target": target,
                "label": label,
                "sourceHandle": source_handle
            })
        return edge_map

    def _find_start_node(self, nodes: list) -> Optional[Dict]:
        """Find the start node in the workflow."""
        for node in nodes:
            if node.get("type") == "start":
                return node
        # Fallback: first node
        return nodes[0] if nodes else None

    def _get_next_node(
        self,
        current_id: str,
        edge_map: Dict,
        node_map: Dict
    ) -> Optional[str]:
        """Determine the next node to execute."""
        edges = edge_map.get(current_id, [])
        if not edges:
            return None

        node = node_map.get(current_id, {})
        node_type = node.get("type", "")

        # For condition nodes, use condition result to choose branch
        if node_type == "condition":
            condition_result = self.variables.get("_condition_result", True)
            for edge in edges:
                handle = edge.get("sourceHandle", "")
                if condition_result and handle == "true":
                    return edge["target"]
                elif not condition_result and handle == "false":
                    return edge["target"]
            # Default: first edge
            return edges[0]["target"] if edges else None

        # For loop nodes
        if node_type == "loop":
            params = node.get("data", {}).get("params", {})
            count = int(params.get("count", 1))
            counter_var = params.get("counterVariable", "_loop_counter")
            current_iter = self.variables.get(counter_var, 0)

            for edge in edges:
                handle = edge.get("sourceHandle", "")
                if current_iter < count and handle == "loop":
                    return edge["target"]
                elif current_iter >= count and handle == "done":
                    return edge["target"]
            return edges[0]["target"] if edges else None

        # Default: first edge
        return edges[0]["target"] if edges else None

    def _log(
        self,
        instance_id: UUID,
        level: str,
        message: str,
        node_id: str = None,
        node_name: str = None,
        action_type: str = None,
        details: Dict = None
    ):
        """Create an execution log entry."""
        log = ExecutionLog(
            instance_id=instance_id,
            node_id=node_id,
            node_name=node_name,
            action_type=action_type,
            level=level,
            message=message,
            details=details or {},
        )
        self.db.add(log)
        self.db.commit()
