import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { modules } from "../data/modules";
import "../styles/module.scss";

const ModulePage = () => {
  const { moduleId } = useParams();
  const navigate = useNavigate();

  const module = Object.values(modules).find(
    (m) => m.id === moduleId
  );

  const [selectedMode, setSelectedMode] =
    useState("placement");

  if (!module) {
    return <h1>Module not found</h1>;
  }

  const mustKnowTopics =
    module.modes[selectedMode].categories.mustKnow || [];

  return (
    <div className="module-page">
      <div className="module-container">

        {/* SIDEBAR */}
        <aside className="module-sidebar">
          <button
            className="back-button"
            onClick={() => navigate(-1)}
          >
            ← Back
          </button>

          <h1 className="module-title">
            {module.title}
          </h1>

          <p className="module-subtitle">
            Placement-focused preparation system
            for EE core students.
          </p>

          {/* MODE TOGGLE */}
          <div className="mode-toggle">
            <button
              className={
                selectedMode === "placement"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setSelectedMode("placement")
              }
            >
              Placement
            </button>

            <button
              className={
                selectedMode === "gate"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setSelectedMode("gate")
              }
            >
              GATE
            </button>
          </div>
        </aside>

        {/* CONTENT */}
        <main className="module-content">

          {/* MUST KNOW */}
          <section className="module-section">
            <div className="section-header">
              <h2>Must Know</h2>
              <p>
                High-priority topics frequently
                asked in placements
              </p>
            </div>

            <div className="topic-grid">
              {mustKnowTopics.map((topic) => (
                <div
                  className="topic-card"
                  key={topic.id}
                >
                  <div className="topic-top">
                    <h3>{topic.title}</h3>

                    <span className="difficulty-badge">
                      {topic.difficulty}
                    </span>
                  </div>

                  <p className="topic-overview">
                    {topic.overview}
                  </p>

                  <div className="topic-meta">
                    <span>
                      ⏱ {topic.estimatedTime}
                    </span>

                    <span>
                      High priority {topic.priority}
                    </span>
                  </div>

                  <div className="topic-company">
                    <strong>Asked in:</strong>{" "}
                    {topic.askedIn.join(" • ")}
                  </div>

                  <div className="topic-learn">
                    <h4>What to Learn</h4>

                    <ul>
                      {topic.whatToLearn.map(
                        (item) => (
                          <li key={item}>
                            {item}
                          </li>
                        )
                      )}
                    </ul>
                  </div>

                  <button
                    className="start-topic-btn"
                    onClick={() =>
                      navigate(
                        `/student/topic/${topic.id}`
                      )
                    }
                  >
                    Start Topic
                  </button>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};

export default ModulePage;