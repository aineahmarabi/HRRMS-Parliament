-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SYSTEM_ADMIN', 'HR_OFFICER', 'DEPARTMENT_HEAD');

-- CreateEnum
CREATE TYPE "House" AS ENUM ('NATIONAL_ASSEMBLY', 'SENATE', 'PARLIAMENTARY_JOINT_SERVICES');

-- CreateEnum
CREATE TYPE "PlacementType" AS ENUM ('INTERN', 'ATTACHEE');

-- CreateEnum
CREATE TYPE "CohortType" AS ENUM ('INTERN', 'ATTACHEE', 'MIXED');

-- CreateEnum
CREATE TYPE "CohortStatus" AS ENUM ('PLANNED', 'ACTIVE', 'CLOSED');

-- CreateEnum
CREATE TYPE "PlacementStatus" AS ENUM ('UPCOMING', 'ACTIVE', 'COMPLETED', 'EXTENDED', 'WITHDRAWN', 'TERMINATED');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'INTERSEX');

-- CreateEnum
CREATE TYPE "EducationLevel" AS ENUM ('CERTIFICATE', 'DIPLOMA', 'DEGREE', 'MASTERS', 'OTHER');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('NATIONAL_ID', 'CV', 'ACADEMIC_CERTIFICATES', 'INSTITUTION_INTRO_LETTER', 'INSURANCE', 'KRA_PIN', 'GOOD_CONDUCT', 'NDA', 'OFFER_LETTER', 'OTHER');

-- CreateEnum
CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'ABSENT', 'LEAVE', 'SICK', 'OFF_DUTY');

-- CreateEnum
CREATE TYPE "EvalPeriod" AS ENUM ('MID_TERM', 'FINAL', 'MONTHLY');

-- CreateEnum
CREATE TYPE "Recommendation" AS ENUM ('HIGHLY_RECOMMENDED', 'RECOMMENDED', 'NOT_RECOMMENDED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "departmentId" TEXT,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "failedLogins" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "lastLoginAt" TIMESTAMP(3),
    "passwordChangedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Department" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "house" "House" NOT NULL,
    "directorate" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "isSample" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cohort" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "CohortType" NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "capacity" INTEGER NOT NULL,
    "status" "CohortStatus" NOT NULL DEFAULT 'PLANNED',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Cohort_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trainee" (
    "id" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "middleName" TEXT,
    "lastName" TEXT NOT NULL,
    "nationalIdNo" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "dateOfBirth" DATE NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "county" TEXT NOT NULL,
    "subCounty" TEXT,
    "postalAddress" TEXT,
    "personWithDisability" BOOLEAN NOT NULL DEFAULT false,
    "disabilityDetails" TEXT,
    "photoPath" TEXT,
    "kinName" TEXT NOT NULL,
    "kinRelationship" TEXT NOT NULL,
    "kinPhone" TEXT NOT NULL,
    "institution" TEXT NOT NULL,
    "course" TEXT NOT NULL,
    "level" "EducationLevel" NOT NULL,
    "yearOfStudy" INTEGER,
    "admissionNo" TEXT,
    "graduationYear" INTEGER,
    "kraPin" TEXT,
    "insurancePolicyNo" TEXT,
    "insuranceExpiry" DATE,
    "ndaSigned" BOOLEAN NOT NULL DEFAULT false,
    "ndaSignedAt" DATE,
    "archivedAt" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Trainee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Placement" (
    "id" TEXT NOT NULL,
    "traineeId" TEXT NOT NULL,
    "type" "PlacementType" NOT NULL,
    "refNo" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "cohortId" TEXT,
    "supervisorUserId" TEXT,
    "supervisorName" TEXT,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "status" "PlacementStatus" NOT NULL DEFAULT 'UPCOMING',
    "exitDate" DATE,
    "exitReason" TEXT,
    "monthlyStipend" DECIMAL(10,2),
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Placement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TraineeDocument" (
    "id" TEXT NOT NULL,
    "traineeId" TEXT NOT NULL,
    "placementId" TEXT,
    "type" "DocumentType" NOT NULL,
    "originalName" TEXT NOT NULL,
    "storedPath" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TraineeDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AttendanceRecord" (
    "id" TEXT NOT NULL,
    "traineeId" TEXT NOT NULL,
    "placementId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "AttendanceStatus" NOT NULL,
    "remarks" TEXT,
    "markedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Evaluation" (
    "id" TEXT NOT NULL,
    "traineeId" TEXT NOT NULL,
    "placementId" TEXT NOT NULL,
    "evaluatorId" TEXT NOT NULL,
    "period" "EvalPeriod" NOT NULL,
    "periodMonth" DATE,
    "punctuality" INTEGER NOT NULL,
    "qualityOfWork" INTEGER NOT NULL,
    "initiative" INTEGER NOT NULL,
    "teamwork" INTEGER NOT NULL,
    "communication" INTEGER NOT NULL,
    "conduct" INTEGER NOT NULL,
    "comments" TEXT NOT NULL,
    "recommendation" "Recommendation" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Evaluation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TraineeNote" (
    "id" TEXT NOT NULL,
    "traineeId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TraineeNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "summary" JSONB,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefCounter" (
    "type" "PlacementType" NOT NULL,
    "year" INTEGER NOT NULL,
    "lastValue" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "RefCounter_pkey" PRIMARY KEY ("type","year")
);

-- CreateTable
CREATE TABLE "Setting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,

    CONSTRAINT "Setting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_departmentId_idx" ON "User"("departmentId");

-- CreateIndex
CREATE UNIQUE INDEX "Department_code_key" ON "Department"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Trainee_nationalIdNo_key" ON "Trainee"("nationalIdNo");

-- CreateIndex
CREATE INDEX "Trainee_lastName_firstName_idx" ON "Trainee"("lastName", "firstName");

-- CreateIndex
CREATE INDEX "Trainee_institution_idx" ON "Trainee"("institution");

-- CreateIndex
CREATE INDEX "Trainee_county_idx" ON "Trainee"("county");

-- CreateIndex
CREATE INDEX "Trainee_archivedAt_idx" ON "Trainee"("archivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Placement_refNo_key" ON "Placement"("refNo");

-- CreateIndex
CREATE INDEX "Placement_traineeId_idx" ON "Placement"("traineeId");

-- CreateIndex
CREATE INDEX "Placement_departmentId_status_idx" ON "Placement"("departmentId", "status");

-- CreateIndex
CREATE INDEX "Placement_cohortId_idx" ON "Placement"("cohortId");

-- CreateIndex
CREATE INDEX "Placement_endDate_idx" ON "Placement"("endDate");

-- CreateIndex
CREATE INDEX "TraineeDocument_traineeId_type_idx" ON "TraineeDocument"("traineeId", "type");

-- CreateIndex
CREATE INDEX "AttendanceRecord_date_idx" ON "AttendanceRecord"("date");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceRecord_placementId_date_key" ON "AttendanceRecord"("placementId", "date");

-- CreateIndex
CREATE INDEX "Evaluation_traineeId_idx" ON "Evaluation"("traineeId");

-- CreateIndex
CREATE UNIQUE INDEX "Evaluation_placementId_period_periodMonth_key" ON "Evaluation"("placementId", "period", "periodMonth");

-- CreateIndex
CREATE INDEX "TraineeNote_traineeId_createdAt_idx" ON "TraineeNote"("traineeId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_userId_createdAt_idx" ON "AuditLog"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Placement" ADD CONSTRAINT "Placement_traineeId_fkey" FOREIGN KEY ("traineeId") REFERENCES "Trainee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Placement" ADD CONSTRAINT "Placement_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Placement" ADD CONSTRAINT "Placement_cohortId_fkey" FOREIGN KEY ("cohortId") REFERENCES "Cohort"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Placement" ADD CONSTRAINT "Placement_supervisorUserId_fkey" FOREIGN KEY ("supervisorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TraineeDocument" ADD CONSTRAINT "TraineeDocument_traineeId_fkey" FOREIGN KEY ("traineeId") REFERENCES "Trainee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TraineeDocument" ADD CONSTRAINT "TraineeDocument_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_traineeId_fkey" FOREIGN KEY ("traineeId") REFERENCES "Trainee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "Placement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_markedById_fkey" FOREIGN KEY ("markedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_traineeId_fkey" FOREIGN KEY ("traineeId") REFERENCES "Trainee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_placementId_fkey" FOREIGN KEY ("placementId") REFERENCES "Placement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_evaluatorId_fkey" FOREIGN KEY ("evaluatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TraineeNote" ADD CONSTRAINT "TraineeNote_traineeId_fkey" FOREIGN KEY ("traineeId") REFERENCES "Trainee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TraineeNote" ADD CONSTRAINT "TraineeNote_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ------------- Hand-written constraints (Prisma cannot express these) -------------
-- A department head must belong to a department.
ALTER TABLE "User" ADD CONSTRAINT "User_head_requires_department"
  CHECK ("role" <> 'DEPARTMENT_HEAD' OR "departmentId" IS NOT NULL);

-- Evaluation scores are 1-5.
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_scores_range" CHECK (
  "punctuality"   BETWEEN 1 AND 5 AND "qualityOfWork" BETWEEN 1 AND 5 AND
  "initiative"    BETWEEN 1 AND 5 AND "teamwork"      BETWEEN 1 AND 5 AND
  "communication" BETWEEN 1 AND 5 AND "conduct"       BETWEEN 1 AND 5
);

-- periodMonth is required (and the 1st of the month) for MONTHLY evaluations, NULL otherwise.
ALTER TABLE "Evaluation" ADD CONSTRAINT "Evaluation_period_month" CHECK (
  ("period" = 'MONTHLY' AND "periodMonth" IS NOT NULL AND EXTRACT(DAY FROM "periodMonth") = 1)
  OR ("period" <> 'MONTHLY' AND "periodMonth" IS NULL)
);

-- NULLs are distinct in unique indexes, so enforce one MID_TERM / FINAL per placement explicitly.
CREATE UNIQUE INDEX "Evaluation_placement_nonmonthly_key"
  ON "Evaluation" ("placementId", "period") WHERE "period" <> 'MONTHLY';

-- Placement dates must be coherent.
ALTER TABLE "Placement" ADD CONSTRAINT "Placement_dates" CHECK ("endDate" >= "startDate");
