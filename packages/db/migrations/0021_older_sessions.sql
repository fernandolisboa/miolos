DELETE FROM "sessions" s USING "users" u
 WHERE s."user_id" = u."id" AND u."email" IS NOT NULL AND s."created_at" < u."recovery_consent_at";
