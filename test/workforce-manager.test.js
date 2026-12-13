import test from "node:test";
import assert from "node:assert/strict";
import { createWorkforceManager } from "../src/workforce-manager.js";

test("plans a mission and assigns matching specialists", () => {
  const manager = createWorkforceManager();
  const mission = manager.planMission({
    title: "NOVA CITY architecture",
    objective: "Research architecture references and create a 3D city layout",
    projectId: "nova-city"
  });

  assert.equal(mission.status, "planned");
  assert.ok(mission.tasks.some(task => task.agentId === "web_researcher"));
  assert.ok(mission.tasks.some(task => task.agentId === "three_d_architect"));
  assert.equal(manager.getMission(mission.id).id, mission.id);
});

test("requires explicit approval for risky missions", async () => {
  const manager = createWorkforceManager();
  const mission = manager.planMission({
    title: "Publish release",
    objective: "Deploy the application",
    riskFlags: ["public_deployment"]
  });

  assert.equal(mission.status, "awaiting_approval");
  await assert.rejects(
    manager.executeMission(mission.id),
    /requires human approval/
  );

  const approved = manager.approveMission(mission.id, {
    approved: true,
    approvedBy: "project-owner"
  });
  assert.equal(approved.status, "planned");
});

test("rejects a risky mission without executing it", async () => {
  const manager = createWorkforceManager();
  const mission = manager.planMission({
    title: "Delete old data",
    objective: "Remove obsolete project data",
    riskFlags: ["destructive_change"]
  });
  manager.approveMission(mission.id, { approved: false, approvedBy: "owner" });

  await assert.rejects(manager.executeMission(mission.id), /was rejected/);
  assert.equal(manager.getMission(mission.id).status, "rejected");
});

test("marks missing specialist adapters as blocked instead of pretending work ran", async () => {
  const manager = createWorkforceManager();
  const mission = manager.planMission({
    title: "Build feature",
    objective: "Implement a software application"
  });
  const result = await manager.executeMission(mission.id);

  assert.equal(result.status, "blocked");
  assert.ok(result.tasks.every(task => task.status === "blocked"));
});

test("runs connected adapters and records their results", async () => {
  const manager = createWorkforceManager();
  const mission = manager.planMission({
    title: "Write project documentation",
    objective: "Create documentation and a roadmap"
  });
  const result = await manager.executeMission(mission.id, {
    agentAdapters: {
      knowledge_manager: async ({ task }) => ({ summary: `Finished: ${task.agentName}` })
    }
  });

  assert.equal(result.status, "completed");
  assert.equal(result.tasks[0].result.summary, "Finished: Knowledge Manager");
});

test("validates mission input and unknown risk flags", () => {
  const manager = createWorkforceManager();
  assert.throws(() => manager.planMission({ title: "", objective: "Do work" }), /title/);
  assert.throws(() => manager.planMission({
    title: "Unsafe",
    objective: "Do work",
    riskFlags: ["unknown"]
  }), /Unknown risk flag/);
});
