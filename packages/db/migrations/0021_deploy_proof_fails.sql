CREATE SEQUENCE "deploy_proof_rolled_back";--> statement-breakpoint
DO $$ BEGIN
  IF current_setting('neon.endpoint_id', true) IS NOT NULL THEN
    RAISE EXCEPTION 'throwaway migration: this failure is the proof';
  END IF;
END $$;
