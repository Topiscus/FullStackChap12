import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "dotenv";
import { PrismaClient } from "../../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

function getDatabaseTarget(connectionString: string) {
    const url = new URL(connectionString);
    const defaultPort = url.protocol === "postgresql:" || url.protocol === "postgres:"
        ? "5432"
        : url.port;
    return `${url.hostname}:${url.port || defaultPort}${url.pathname}`;
}

function assertDedicatedTestDatabase() {
    const testDatabaseUrl = process.env.DATABASE_URL;
    const applicationEnvPath = resolve(process.cwd(), ".env");

    if (!testDatabaseUrl) {
        throw new Error("Integration tests require DATABASE_URL to be set.");
    }

    if (!existsSync(applicationEnvPath)) {
        throw new Error("Cannot verify the integration database without a project .env file.");
    }

    const applicationDatabaseUrl = parse(readFileSync(applicationEnvPath)).DATABASE_URL;
    if (!applicationDatabaseUrl) {
        throw new Error("The project .env file must define DATABASE_URL for integration tests.");
    }

    if (getDatabaseTarget(testDatabaseUrl) === getDatabaseTarget(applicationDatabaseUrl)) {
        throw new Error(
            "Refusing to clean the integration database because it matches the application database. Configure a separate test database in .env.test."
        );
    }
}

assertDedicatedTestDatabase();

const adapter = new PrismaPg({
connectionString: process.env.DATABASE_URL!,
});
export const prisma = new PrismaClient({ adapter });

export async function cleanDb() {
    await prisma.$transaction([
        prisma.refreshToken.deleteMany(),
        prisma.post.deleteMany(),
        prisma.profile.deleteMany(),
        prisma.category.deleteMany(),
        prisma.user.deleteMany(),
    ]);
}