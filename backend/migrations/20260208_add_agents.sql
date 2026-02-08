CREATE TABLE IF NOT EXISTS agents (
    id UUID PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    host VARCHAR(255) NOT NULL,
    port INTEGER NOT NULL,
    description TEXT DEFAULT '',
    tags JSON DEFAULT '[]'::json,
    status VARCHAR(20) DEFAULT 'pending',
    last_heartbeat TIMESTAMP NULL,
    is_active BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agents_status ON agents (status);
CREATE INDEX IF NOT EXISTS idx_agents_is_active ON agents (is_active);

ALTER TABLE workflow_instances
    ADD COLUMN IF NOT EXISTS agent_id UUID;

DO $$
BEGIN
    ALTER TABLE workflow_instances
        ADD CONSTRAINT workflow_instances_agent_id_fkey
        FOREIGN KEY (agent_id) REFERENCES agents (id);
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_workflow_instances_agent_id ON workflow_instances (agent_id);
