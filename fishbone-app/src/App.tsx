import { useState } from "react";
import type { Cause } from "./types";
import "./App.css";
import Fishbone from "./Fishbone";

function CauseEditor({
    cause,
    onUpdate,
    onDelete,
}: {
    cause: Cause;
    onUpdate: (updated: Cause) => void;
    onDelete?: () => void;
}) {
    const updateField = <K extends keyof Cause>(key: K, value: Cause[K]) => {
        onUpdate({ ...cause, [key]: value });
    };

    const addChild = () => {
        updateField("children", [
            ...cause.children,
            {
                id: crypto.randomUUID(),
                title: "New Cause",
                likelihood: "Possible",
                description: "",
                children: [],
            },
        ]);
    };

    const updateChild = (index: number, updatedChild: Cause) => {
        const newChildren = [...cause.children];
        newChildren[index] = updatedChild;
        updateField("children", newChildren);
    };

    const deleteChild = (index: number) => {
        const newChildren = cause.children.filter((_: unknown, i: number) => i !== index);
        updateField("children", newChildren);
    };

    return (
        <div className="card">
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <input
                    value={cause.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    style={{ flex: 1 }}
                />
                {onDelete && (
                    <button
                        onClick={onDelete}
                        style={{
                            padding: "6px 10px",
                            backgroundColor: "#ff6b6b",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "12px",
                        }}
                    >
                        Delete
                    </button>
                )}
            </div>
            <select
                value={cause.likelihood}
                onChange={(e) =>
                    updateField("likelihood", e.target.value as Cause["likelihood"])
                }
            >
                <option>Highly Likely</option>
                <option>Likely</option>
                <option>Possible</option>
                <option>Unlikely</option>
                <option>Not Very Likely</option>
            </select>
            <textarea
                placeholder="Description"
                value={cause.description}
                onChange={(e) => updateField("description", e.target.value)}
            />
            <button className="add-sub" onClick={addChild}>
                + Add Sub-Cause
            </button>

            {cause.children.map((child: Cause, i: number) => (
                <div key={child.id} className="sub-card">
                    <CauseEditor
                        cause={child}
                        onUpdate={(updated) => updateChild(i, updated)}
                        onDelete={() => deleteChild(i)}
                    />
                </div>
            ))}
        </div>
    );
}

export default function App() {
    const [problem, setProblem] = useState("");
    const [causes, setCauses] = useState<Cause[]>([]);

    const addRootCause = () => {
        setCauses((prev) => [
            ...prev,
            {
                id: crypto.randomUUID(),
                title: "New Root Cause",
                likelihood: "Possible",
                description: "",
                children: [],
            },
        ]);
    };

    const updateRootCause = (index: number, updated: Cause) => {
        const next = [...causes];
        next[index] = updated;
        setCauses(next);
    };

    const deleteRootCause = (index: number) => {
        setCauses((prev) => prev.filter((_: unknown, i: number) => i !== index));
    };

    const generatePreview = () => {
        const payload = JSON.stringify({ problem, causes });
        sessionStorage.setItem("fishbone-data", payload);
        window.location.hash = "#/preview";
    };

    return (
        <div className="app">
            <header>
                <h1 style={{ margin: 0, fontSize: 18, padding: 12 }}>Fishbone</h1>
                <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "0 12px" }}>
                    <button onClick={generatePreview}>Generate Preview</button>
                </div>
            </header>

            <main>
                <aside>
                    <input
                        className="problem-input"
                        placeholder="What problem are we trying to solve?"
                        value={problem}
                        onChange={(e) => setProblem(e.target.value)}
                    />
                    <div style={{ height: 12 }} />
                    <button onClick={addRootCause}>+ Add Root Cause</button>
                    {causes.map((cause: Cause, i: number) => (
                        <CauseEditor
                            key={cause.id}
                            cause={cause}
                            onUpdate={(updated) => updateRootCause(i, updated)}
                            onDelete={() => deleteRootCause(i)}
                        />
                    ))}
                </aside>

                <section className="preview">
                    <h2>Diagram Preview</h2>
                    <div className="preview-container">
                        <Fishbone problem={problem} causes={causes} />
                    </div>
                </section>
            </main>
        </div>
    );
}
