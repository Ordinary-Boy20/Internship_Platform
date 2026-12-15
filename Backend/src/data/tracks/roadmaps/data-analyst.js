// From spreadsheets to a portfolio for entry level data analyst roles
const topic = (id, text, module) => ({ id, text, module });
const proof = (id, text) => ({ id, text });

module.exports = {
    method: [
        "Learn each tool on a real dataset, not on toy rows.",
        "Type every query and formula yourself and predict the result first.",
        "Finish each stage with something another person can open and read.",
    ],
    weekly: ["Three sessions on the current tool", "Two sessions on your project", "One session on questions and explaining results aloud"],
    hardware: ["A spreadsheet program", "Python with pandas, or an online notebook", "Power BI Desktop (Windows) or a free dashboard tool", "A public dataset you find interesting"],
    stages: [
        {
            id: "s1", title: "Excel", priority: "Critical", weeks: "2 to 3", why: "Most analyst work and tests start in a spreadsheet.",
            topics: [topic("s1-formulas", "References, conditional totals and lookups", "excel-powerbi"), topic("s1-pivot", "Pivot tables and charts", "excel-powerbi")],
            build: "Clean a messy sales sheet and answer five questions with a pivot table.",
            proof: [proof("s1-p1", "I can do it without searching for each formula")],
        },
        {
            id: "s2", title: "SQL", priority: "Critical", weeks: "3 to 4", why: "The most tested skill for analyst roles.",
            topics: [topic("s2-basic", "Filtering, grouping and joins", "sql"), topic("s2-window", "Window functions, duplicates and second highest", "sql")],
            build: "Design a small shop database and write ten reports on it.",
            proof: [proof("s2-p1", "I can write a join with grouping on paper")],
        },
        {
            id: "s3", title: "Statistics", priority: "High", weeks: "3", why: "It separates an analyst from a report maker.",
            topics: [topic("s3-describe", "Averages, spread and probability", "statistics"), topic("s3-test", "Sampling, hypothesis tests and correlation", "statistics")],
            build: "Compare two groups in a dataset and write what you can and cannot conclude.",
            proof: [proof("s3-p1", "I can explain a p-value in plain words")],
        },
        {
            id: "s4", title: "Python", priority: "High", weeks: "3 to 4", why: "For cleaning and analysis that spreadsheets handle badly.",
            topics: [topic("s4-core", "Python basics", "python"), topic("s4-pandas", "pandas: load, clean, group and merge", "python")],
            build: "An exploratory analysis notebook with clear charts and conclusions.",
            proof: [proof("s4-p1", "My notebook runs from top to bottom on a fresh start")],
        },
        {
            id: "s5", title: "Dashboards and storytelling", priority: "High", weeks: "2 to 3", why: "Interviews ask what you found and why it matters.",
            topics: [topic("s5-model", "Data model and DAX", "excel-powerbi"), topic("s5-story", "Presenting one finding and one recommendation")],
            build: "A one page dashboard with a short written recommendation.",
            proof: [proof("s5-p1", "I can present it in three minutes")],
        },
    ],
    projects: [
        {
            id: "p1", title: "Portfolio case study", after: "stage 5", build: "One dataset taken from raw files to a recommendation using SQL, Python and a dashboard.",
            deliver: [proof("p1-d1", "A README stating the question and the answer"), proof("p1-d2", "Queries and notebook in Git"), proof("p1-d3", "The dashboard or its screenshots")],
        },
    ],
};
