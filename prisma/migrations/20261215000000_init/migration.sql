CREATE TABLE "app_state" (
  "id" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "app_state_pkey" PRIMARY KEY ("id")
);
