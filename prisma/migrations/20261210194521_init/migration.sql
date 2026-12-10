-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('MEDEWERKER', 'SCHOOLLEIDER', 'ROOSTERMAKER');

-- CreateEnum
CREATE TYPE "Status" AS ENUM ('CONCEPT', 'INGEDIEND', 'IN_BEHANDELING', 'GOEDGEKEURD', 'AFGEWEZEN', 'VERWERKT');

-- CreateEnum
CREATE TYPE "RoosterVersie" AS ENUM ('ORIGINEEL', 'AANGEPAST');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "naam" TEXT NOT NULL,
    "afkorting" TEXT NOT NULL,
    "wachtwoordHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "actief" BOOLEAN NOT NULL DEFAULT true,
    "aangemaaktOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sessie" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "verlooptOp" TIMESTAMP(3) NOT NULL,
    "aangemaaktOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Sessie_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Formulier" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "schooljaar" TEXT NOT NULL,
    "huidigeWtf" INTEGER,
    "gewensteWtf" INTEGER,
    "verlof" INTEGER,
    "leeftijdKinderen" TEXT,
    "kinderenOpCals" BOOLEAN,
    "klassenKinderen" TEXT,
    "toelichting" TEXT,
    "status" "Status" NOT NULL DEFAULT 'CONCEPT',
    "vorigeStatus" "Status",
    "ingediendOp" TIMESTAMP(3),
    "aangepastDoorId" TEXT,
    "aangepastOp" TIMESTAMP(3),
    "verwerktDoorId" TEXT,
    "verwerktOp" TIMESTAMP(3),
    "aangemaaktOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gewijzigdOp" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Formulier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoosterCel" (
    "formulierId" TEXT NOT NULL,
    "versie" "RoosterVersie" NOT NULL,
    "dag" INTEGER NOT NULL,
    "uur" INTEGER NOT NULL,
    "prioriteit" INTEGER NOT NULL,

    CONSTRAINT "RoosterCel_pkey" PRIMARY KEY ("formulierId","versie","dag","uur")
);

-- CreateTable
CREATE TABLE "Beoordeling" (
    "id" TEXT NOT NULL,
    "formulierId" TEXT NOT NULL,
    "auteurId" TEXT NOT NULL,
    "besluit" "Status" NOT NULL,
    "feedback" TEXT NOT NULL,
    "aangemaaktOp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Beoordeling_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StatusWijziging" (
    "id" TEXT NOT NULL,
    "formulierId" TEXT NOT NULL,
    "van" "Status" NOT NULL,
    "naar" "Status" NOT NULL,
    "doorId" TEXT NOT NULL,
    "reden" TEXT,
    "op" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StatusWijziging_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Indiening" (
    "id" TEXT NOT NULL,
    "formulierId" TEXT NOT NULL,
    "volgnummer" INTEGER NOT NULL,
    "ingediendOp" TIMESTAMP(3) NOT NULL,
    "ingetrokkenOp" TIMESTAMP(3),
    "momentopname" TEXT NOT NULL,

    CONSTRAINT "Indiening_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Sessie_tokenHash_key" ON "Sessie"("tokenHash");

-- CreateIndex
CREATE INDEX "Sessie_userId_idx" ON "Sessie"("userId");

-- CreateIndex
CREATE INDEX "Formulier_schooljaar_status_idx" ON "Formulier"("schooljaar", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Formulier_userId_schooljaar_key" ON "Formulier"("userId", "schooljaar");

-- CreateIndex
CREATE INDEX "Beoordeling_formulierId_idx" ON "Beoordeling"("formulierId");

-- CreateIndex
CREATE INDEX "StatusWijziging_formulierId_idx" ON "StatusWijziging"("formulierId");

-- CreateIndex
CREATE UNIQUE INDEX "Indiening_formulierId_volgnummer_key" ON "Indiening"("formulierId", "volgnummer");

-- AddForeignKey
ALTER TABLE "Sessie" ADD CONSTRAINT "Sessie_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Formulier" ADD CONSTRAINT "Formulier_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Formulier" ADD CONSTRAINT "Formulier_aangepastDoorId_fkey" FOREIGN KEY ("aangepastDoorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Formulier" ADD CONSTRAINT "Formulier_verwerktDoorId_fkey" FOREIGN KEY ("verwerktDoorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoosterCel" ADD CONSTRAINT "RoosterCel_formulierId_fkey" FOREIGN KEY ("formulierId") REFERENCES "Formulier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Beoordeling" ADD CONSTRAINT "Beoordeling_formulierId_fkey" FOREIGN KEY ("formulierId") REFERENCES "Formulier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Beoordeling" ADD CONSTRAINT "Beoordeling_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusWijziging" ADD CONSTRAINT "StatusWijziging_formulierId_fkey" FOREIGN KEY ("formulierId") REFERENCES "Formulier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StatusWijziging" ADD CONSTRAINT "StatusWijziging_doorId_fkey" FOREIGN KEY ("doorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Indiening" ADD CONSTRAINT "Indiening_formulierId_fkey" FOREIGN KEY ("formulierId") REFERENCES "Formulier"("id") ON DELETE CASCADE ON UPDATE CASCADE;
