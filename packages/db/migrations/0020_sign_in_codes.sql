ALTER TABLE "attach_tokens" DROP CONSTRAINT "attach_tokens_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "attach_tokens" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "attach_tokens" ADD COLUMN "attempts_left" smallint;--> statement-breakpoint
ALTER TABLE "attach_tokens" ADD CONSTRAINT "attach_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;