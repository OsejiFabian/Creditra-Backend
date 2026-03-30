-- Admin audit log: track credit lifecycle actions for compliance
-- Addresses issue #131: Persist who suspended, closed, or defaulted a line

-- Admin audit log table
CREATE TABLE admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('suspend', 'close', 'default', 'resume', 'modify_terms')),
  credit_line_id UUID NOT NULL REFERENCES credit_lines(id) ON DELETE RESTRICT,
  previous_status TEXT,
  new_status TEXT,
  payload_hash TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for efficient querying
CREATE INDEX admin_audit_logs_admin_id_idx ON admin_audit_logs(admin_id);
CREATE INDEX admin_audit_logs_credit_line_id_idx ON admin_audit_logs(credit_line_id);
CREATE INDEX admin_audit_logs_action_type_idx ON admin_audit_logs(action_type);
CREATE INDEX admin_audit_logs_created_at_idx ON admin_audit_logs(created_at DESC);
CREATE INDEX admin_audit_logs_credit_line_created_idx ON admin_audit_logs(credit_line_id, created_at DESC);

-- Composite index for common admin queries
CREATE INDEX admin_audit_logs_admin_action_created_idx ON admin_audit_logs(admin_id, action_type, created_at DESC);

-- Comments for documentation
COMMENT ON TABLE admin_audit_logs IS 'Audit trail of admin actions on credit lines for compliance review';
COMMENT ON COLUMN admin_audit_logs.admin_id IS 'Identifier of the admin who performed the action';
COMMENT ON COLUMN admin_audit_logs.action_type IS 'Type of action: suspend, close, default, resume, modify_terms';
COMMENT ON COLUMN admin_audit_logs.credit_line_id IS 'Reference to the affected credit line';
COMMENT ON COLUMN admin_audit_logs.previous_status IS 'Status before the action (for state transitions)';
COMMENT ON COLUMN admin_audit_logs.new_status IS 'Status after the action';
COMMENT ON COLUMN admin_audit_logs.payload_hash IS 'Hash of the request payload for integrity verification';
COMMENT ON COLUMN admin_audit_logs.metadata IS 'Additional context (IP address, user agent, etc.)';

-- Row Level Security (RLS) for admin-only access
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;

-- Policy: Only admins can read audit logs
-- Note: This assumes admin identification is handled at the application level
-- through the API key authentication system
CREATE POLICY admin_audit_logs_read_policy ON admin_audit_logs
  FOR SELECT USING (true); -- Access controlled at application layer

-- Policy: Only application can insert audit logs
CREATE POLICY admin_audit_logs_insert_policy ON admin_audit_logs
  FOR INSERT WITH CHECK (true); -- Access controlled at application layer
