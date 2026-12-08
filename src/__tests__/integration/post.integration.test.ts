import { afterAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import app from "../../app.js";
import { createTestUser } from "./helpers.js";
import { cleanDb, prisma } from "./setup.js";

describe("Post tags and discovery (integration)", () => {
    beforeEach(async () => {
        await cleanDb();
    });

    afterAll(async () => {
        await cleanDb();
        await prisma.$disconnect();
    });

    it("creates tags, then exposes them for published feed filters", async () => {
        const { accessToken } = await createTestUser();
        const authorization = `Bearer ${accessToken}`;

        const created = await request(app)
            .post("/api/v1/posts")
            .set("Authorization", authorization)
            .send({
                title: "A careful programming story",
                content: "An article about static types.",
                categoryNames: ["TypeScript", "Frontend"],
            })
            .expect(201);

        expect(created.body.published).toBe(false);
        const createdCategoryNames = created.body.categories.map(
            (category: { name: string }) => category.name
        );
        expect(createdCategoryNames).toHaveLength(2);
        expect(createdCategoryNames).toEqual(
            expect.arrayContaining(["TypeScript", "Frontend"])
        );

        const draftFeed = await request(app)
            .get("/api/v1/posts?published=true")
            .expect(200);
        expect(draftFeed.body.data).toHaveLength(0);
        expect(draftFeed.body.categories).toHaveLength(0);

        await request(app)
            .patch(`/api/v1/posts/${created.body.id}/publish`)
            .set("Authorization", authorization)
            .expect(200);

        const tagSearch = await request(app)
            .get("/api/v1/posts?published=true&search=frontend")
            .expect(200);
        expect(tagSearch.body.data).toHaveLength(1);

        const filteredFeed = await request(app)
            .get("/api/v1/posts?published=true&category=Frontend")
            .expect(200);
        expect(filteredFeed.body.data).toHaveLength(1);
        expect(filteredFeed.body.data[0].categories.map(
            (category: { name: string }) => category.name
        )).toContain("Frontend");
        expect(filteredFeed.body.categories.map(
            (category: { name: string }) => category.name
        )).toEqual(["Frontend", "TypeScript"]);
    });

    it("rejects malformed tag input", async () => {
        const { accessToken } = await createTestUser();

        await request(app)
            .post("/api/v1/posts")
            .set("Authorization", `Bearer ${accessToken}`)
            .send({
                title: "Untyped tags",
                content: "This should not be stored.",
                categoryNames: "TypeScript",
            })
            .expect(400);

        expect(await prisma.post.count()).toBe(0);
    });
});
