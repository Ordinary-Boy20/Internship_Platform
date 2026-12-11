
/* =========================================
   IMPORTS
========================================= */

import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { modules } from "../data/modules";
import "../styles/topic.scss";

/* =========================================
   TOPIC PAGE COMPONENT
========================================= */

const TopicPage = () => {

  /* =========================================
     ROUTE PARAMS + NAVIGATION
  ========================================= */

  const { topicId } = useParams();
  const navigate = useNavigate();

  /* =========================================
     TOPIC COMPLETION STATE
  ========================================= */

  const [isCompleted, setIsCompleted] =
    useState(false);

  /* =========================================
     GLOBAL TOPIC SEARCH ENGINE
     modules → modes → categories → topic
  ========================================= */

  let foundTopic = null;

  Object.values(modules).forEach((module) => {

    Object.values(module.modes).forEach((mode) => {

      Object.values(mode.categories).forEach(
        (categoryArray) => {

          const topic = categoryArray.find(
            (topic) => topic.id === topicId
          );

          if (topic) {
            foundTopic = topic;
          }
        }
      );
    });
  });

  /* =========================================
     CHECK COMPLETION STATUS
     (hooks must run before any early return)
  ========================================= */

  useEffect(() => {

    let completedTopics = {};

    try {
      completedTopics =
        JSON.parse(
          localStorage.getItem(
            "completedTopics"
          )
        ) || {};
    } catch {
      completedTopics = {};
    }

    setIsCompleted(
      !!completedTopics[
        foundTopic?.id
      ]
    );

  }, [foundTopic?.id]);

  /* =========================================
     SAFETY CHECK (after all hooks)
  ========================================= */

  if (!foundTopic) {
    return (
      <h1>
        Topic Not Found.
        This topic may have been removed
        or does not exist.
      </h1>
    );
  }

  /* =========================================
     TOGGLE TOPIC COMPLETION
  ========================================= */

  const handleToggleComplete = () => {

    let completedTopics = {};

    try {
      completedTopics =
        JSON.parse(
          localStorage.getItem(
            "completedTopics"
          )
        ) || {};
    } catch {
      completedTopics = {};
    }

    if (
      completedTopics[
        foundTopic.id
      ]
    ) {

      delete completedTopics[
        foundTopic.id
      ];

      setIsCompleted(false);

    } else {

      completedTopics[
        foundTopic.id
      ] = true;

      setIsCompleted(true);
    }

    localStorage.setItem(
      "completedTopics",
      JSON.stringify(
        completedTopics
      )
    );
  };

  /* =========================================
     PAGE UI
  ========================================= */

  return (
    <div className="topic-page">
      <div className="topic-container">

        {/* HEADER */}
        <div className="topic-header">

          <button
            className="back-btn"
            onClick={() => navigate(-1)}
          >
            ← Back
          </button>

          <div>

            <h1>
              {foundTopic.title}
            </h1>

            <div className="topic-meta">

              <span className="badge difficulty">
                {foundTopic.difficulty}
              </span>

              <span>
                ⏱ {foundTopic.estimatedTime}
              </span>

              <span>
                {foundTopic.priority}
              </span>

            </div>

            <button
              className={`complete-btn ${
                isCompleted
                  ? "completed"
                  : ""
              }`}
              onClick={handleToggleComplete}
            >
              {
                isCompleted
                  ? "✓ Completed (Undo)"
                  : "Mark as Completed"
              }
            </button>

          </div>
        </div>

        {/* OVERVIEW */}
        <section className="content-card">

          <h2>Overview</h2>

          <p>
            {foundTopic.overview}
          </p>

        </section>

        {/* LEARNING + PRACTICE */}
        <div className="grid-two">

          <section className="content-card">

            <h2>What To Learn</h2>

            <div className="scroll-box">
              <ul className="styled-list">
                {foundTopic.whatToLearn.map(
                  (item) => (
                    <li key={item}>
                      {item}
                    </li>
                  )
                )}
              </ul>
            </div>

          </section>

          <section className="content-card">

            <h2>
              Practice Checklist
            </h2>

            <div className="scroll-box">
              <ul className="styled-list">
                {foundTopic.practiceChecklist.map(
                  (item) => (
                    <li key={item}>
                      ✓ {item}
                    </li>
                  )
                )}
              </ul>
            </div>

          </section>
        </div>

        {/* INTERVIEW QUESTIONS */}
        <section className="content-card">

          <h2>
            Interview Questions
          </h2>

          <div className="grid-three">

            {/* Basic */}
            <div>

              <h3>Basic</h3>

              <div className="scroll-box">
                <ul className="styled-list">
                  {foundTopic.interviewQuestions.basic.map(
                    (item) => (
                      <li key={item}>
                        {item}
                      </li>
                    )
                  )}
                </ul>
              </div>

            </div>

            {/* Intermediate */}
            <div>

              <h3>Intermediate</h3>

              <div className="scroll-box">
                <ul className="styled-list">
                  {foundTopic.interviewQuestions.intermediate.map(
                    (item) => (
                      <li key={item}>
                        {item}
                      </li>
                    )
                  )}
                </ul>
              </div>

            </div>

            {/* Company Asked */}
            <div>

              <h3>
                Company Asked
              </h3>

              <div className="scroll-box">
                <div className="company-list">

                  {foundTopic.interviewQuestions.companyAsked.map(
                    (item) => (
                      <div
                        key={item.company}
                        className="company-card"
                      >

                        <div className="company-top">

                          <strong>
                            {item.company}
                          </strong>

                          <span>
                            {item.difficulty}
                          </span>

                        </div>

                        <p>
                          {item.question}
                        </p>

                      </div>
                    )
                  )}

                </div>
              </div>

            </div>
          </div>
        </section>

        {/* RESOURCES */}
        <section className="content-card">

          <h2>Resources</h2>

          <div className="grid-three">

            {["learn", "revise", "practice"].map(
              (section) => (
                <div key={section}>

                  <h3>
                    {
                      section.charAt(0)
                        .toUpperCase() +
                      section.slice(1)
                    }
                  </h3>

                  <div className="scroll-box">
                    <div className="resource-list">

                      {foundTopic.resources[
                        section
                      ].map(
                        (resource) => (
                          <a
                            key={
                              resource.title
                            }
                            href={
                              resource.url
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="resource-card"
                          >
                            <strong>
                              {
                                resource.title
                              }
                            </strong>

                            <p>
                              {
                                resource.type
                              }
                            </p>
                          </a>
                        )
                      )}

                    </div>
                  </div>

                </div>
              )
            )}
          </div>
        </section>

        {/* DONE CRITERIA */}
        <section className="content-card">

          <h2>Done Criteria</h2>

          <div className="scroll-box">
            <ul className="styled-list">
              {foundTopic.doneCriteria.map(
                (item) => (
                  <li key={item}>
                    ✓ {item}
                  </li>
                )
              )}
            </ul>
          </div>

        </section>
      </div>
    </div>
  );
};

export default TopicPage;

