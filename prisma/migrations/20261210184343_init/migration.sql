-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "naam" TEXT NOT NULL,
    "afkorting" TEXT NOT NULL,
    "wachtwoordHash" TEXT NOT NULL,
    "rol" TEXT NOT NULL,
    "actief" BOOLEAN NOT NULL DEFAULT true,
    "aangemaaktOp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Sessie" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "verlooptOp" DATETIME NOT NULL,
    "aangemaaktOp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Sessie_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Formulier" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "schooljaar" TEXT NOT NULL,
    "huidigeWtf" INTEGER,
    "gewensteWtf" INTEGER,
    "verlof" INTEGER,
    "leeftijdKinderen" TEXT,
    "kinderenOpCals" BOOLEAN,
    "klassenKinderen" TEXT,
    "toelichting" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CONCEPT',
    "vorigeStatus" TEXT,
    "ingediendOp" DATETIME,
    "aangepastDoorId" TEXT,
    "aangepastOp" DATETIME,
    "verwerktDoorId" TEXT,
    "verwerktOp" DATETIME,
    "aangemaaktOp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gewijzigdOp" DATETIME NOT NULL,
    CONSTRAINT "Formulier_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Formulier_aangepastDoorId_fkey" FOREIGN KEY ("aangepastDoorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Formulier_verwerktDoorId_fkey" FOREIGN KEY ("verwerktDoorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RoosterCel" (
    "formulierId" TEXT NOT NULL,
    "versie" TEXT NOT NULL,
    "dag" INTEGER NOT NULL,
    "uur" INTEGER NOT NULL,
    "prioriteit" INTEGER NOT NULL,

    PRIMARY KEY ("formulierId", "versie", "dag", "uur"),
    CONSTRAINT "RoosterCel_formulierId_fkey" FOREIGN KEY ("formulierId") REFERENCES "Formulier" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Beoordeling" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "formulierId" TEXT NOT NULL,
    "auteurId" TEXT NOT NULL,
    "besluit" TEXT NOT NULL,
    "feedback" TEXT NOT NULL,
    "aangemaaktOp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Beoordeling_formulierId_fkey" FOREIGN KEY ("formulierId") REFERENCES "Formulier" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Beoordeling_auteurId_fkey" FOREIGN KEY ("auteurId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StatusWijziging" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "formulierId" TEXT NOT NULL,
    "van" TEXT NOT NULL,
    "naar" TEXT NOT NULL,
    "doorId" TEXT NOT NULL,
    "reden" TEXT,
    "op" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StatusWijziging_formulierId_fkey" FOREIGN KEY ("formulierId") REFERENCES "Formulier" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StatusWijziging_doorId_fkey" FOREIGN KEY ("doorId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Indiening" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "formulierId" TEXT NOT NULL,
    "volgnummer" INTEGER NOT NULL,
    "ingediendOp" DATETIME NOT NULL,
    "ingetrokkenOp" DATETIME,
    "momentopname" TEXT NOT NULL,
    CONSTRAINT "Indiening_formulierId_fkey" FOREIGN KEY ("formulierId") REFERENCES "Formulier" ("id") ON DELETE CASCADE ON UPDATE CASCADE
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
