-- 为计划任务表添加 agent_id 字段，支持定时任务指定执行节点
ALTER TABLE schedules
    ADD COLUMN IF NOT EXISTS agent_id UUID;

DO $$
BEGIN
    ALTER TABLE schedules
        ADD CONSTRAINT schedules_agent_id_fkey
        FOREIGN KEY (agent_id) REFERENCES agents (id) ON DELETE SET NULL;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_schedules_agent_id ON schedules (agent_id);
