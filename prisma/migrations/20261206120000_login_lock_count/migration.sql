-- Escalating lockouts: each lockout lengthens the next one; reset on a successful sign-in.
ALTER TABLE "User" ADD COLUMN "lockCount" INTEGER NOT NULL DEFAULT 0;
