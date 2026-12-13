// Interview questions for the data analyst and embedded roles. Same shape as techQuestions.js.
// Loaded into the shared question bank (`npm run questions:load`) and used by mock interviews.
const Q = (topic, difficulty, text, points, modelAnswer) => ({
    topic, difficulty, text,
    keyPoints: points.map(([label, keywords]) => ({ label, keywords })),
    modelAnswer,
});

const ROLE_QUESTIONS = [
    // ---------- SQL ----------
    Q("SQL", "easy", "What is the difference between WHERE and HAVING in SQL?", [
        ["WHERE filters rows before grouping", ["before group", "before aggregat", "individual row", "filters row", "each row"]],
        ["HAVING filters groups after aggregation", ["after group", "after aggregat", "filters group", "group by"]],
        ["HAVING can use aggregate functions such as COUNT or SUM", ["count", "sum", "avg", "aggregate function"]]],
        "WHERE filters individual rows before any grouping happens, so it cannot use aggregate functions. HAVING filters the groups produced by GROUP BY, after aggregation, so it can use COUNT, SUM or AVG. For example, WHERE country = 'India' picks the rows, then HAVING SUM(amount) > 10000 keeps only customers whose total is above that."),
    Q("SQL", "easy", "Explain the difference between INNER JOIN and LEFT JOIN with an example.", [
        ["INNER JOIN returns only rows that match in both tables", ["match", "both tables", "common"]],
        ["LEFT JOIN keeps every row of the left table, with NULL where there is no match", ["left table", "all rows", "every row", "null"]],
        ["A concrete example, such as customers with or without orders", ["customer", "order", "employee", "department", "student", "example"]]],
        "INNER JOIN returns only the rows that have a match in both tables. LEFT JOIN returns every row from the left table and fills the right side with NULL where nothing matches. With customers and orders, an inner join lists only customers who ordered; a left join lists all customers, and filtering WHERE order_id IS NULL finds those who never ordered."),
    Q("SQL", "medium", "How would you find the second highest salary in an employee table?", [
        ["Uses a ranking function, a subquery or ORDER BY with LIMIT/OFFSET", ["rank", "row_number", "subquery", "offset", "limit", "max"]],
        ["Handles ties or duplicates, for example DENSE_RANK or DISTINCT", ["dense_rank", "distinct", "tie", "duplicate", "same salary"]],
        ["Says what happens when there is no second value", ["null", "no second", "only one", "empty"]]],
        "I would rank distinct salaries: SELECT salary FROM (SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS r FROM employee) t WHERE r = 2. DENSE_RANK handles ties, so two people with the top salary do not count as first and second. Another way is SELECT MAX(salary) WHERE salary < (SELECT MAX(salary)), which returns NULL when there is no second salary."),
    Q("SQL", "medium", "What are window functions and when would you use one?", [
        ["They calculate across related rows without collapsing them", ["without collaps", "keeps each row", "keeps every row", "keep every row", "not group", "each row", "related rows"]],
        ["OVER with PARTITION BY and ORDER BY defines the window", ["over", "partition", "order by"]],
        ["Uses such as running totals, ranking or comparing with the previous row", ["running total", "rank", "row_number", "lag", "lead", "moving average", "cumulative"]]],
        "A window function calculates over a set of rows related to the current row, but unlike GROUP BY it keeps every row. You define the window with OVER (PARTITION BY ... ORDER BY ...). I use them for running totals, ranking products inside each category, month-on-month change with LAG, and removing duplicates with ROW_NUMBER."),
    Q("SQL", "medium", "A query on a large table is slow. How do you go about making it faster?", [
        ["Look at the execution plan first", ["execution plan", "explain", "query plan"]],
        ["Add or fix indexes on filter and join columns", ["index"]],
        ["Reduce the data read: select fewer columns, filter early, avoid functions on indexed columns", ["select *", "fewer columns", "filter early", "partition", "limit", "function on", "only the columns"]]],
        "First I read the execution plan with EXPLAIN to see where time goes, such as a full table scan or a bad join order. Then I add indexes on the columns used to filter and join, select only the columns I need, filter as early as possible and avoid wrapping indexed columns in functions. For very large tables I consider partitioning or a pre-aggregated summary table, and I measure again after each change."),

    // ---------- Statistics ----------
    Q("Statistics", "easy", "When would you report the median instead of the mean?", [
        ["The mean is pulled by outliers or skew", ["outlier", "skew", "extreme"]],
        ["The median is the middle value and is robust", ["middle", "robust", "not affected", "less affected", "50th"]],
        ["A real example such as income or delivery time", ["income", "salary", "house", "price", "time", "example"]]],
        "I report the median when the data is skewed or has outliers, because the mean gets pulled towards extreme values. The median is the middle value, so a few very large numbers barely move it. Salaries are a good example: a handful of very high earners can raise the average far above what a typical person earns. I often show both, since a big gap between them is itself information."),
    Q("Statistics", "medium", "What does a p-value of 0.03 mean?", [
        ["It is the probability of data this extreme if the null hypothesis were true", ["if the null", "null hypothesis is true", "assuming the null", "under the null", "as extreme", "this extreme"]],
        ["Compared with a significance level such as 0.05 we would reject the null", ["0.05", "significan", "reject", "alpha", "threshold"]],
        ["It is not the probability the hypothesis is true, nor the size of the effect", ["not the probability", "effect size", "practical", "does not mean", "doesn't mean"]]],
        "It means that if the null hypothesis were true, there would be a 3 percent chance of seeing data at least this extreme. At a 0.05 significance level I would reject the null. It does not mean there is a 97 percent chance my hypothesis is correct, and it says nothing about how big the effect is, so I would also report the effect size and a confidence interval."),
    Q("Statistics", "medium", "Explain the difference between correlation and causation.", [
        ["Correlation means two variables move together", ["move together", "relationship", "associated", "association", "vary together"]],
        ["A third factor or reverse direction can explain it", ["confound", "third", "lurking", "reverse", "hidden variable", "coincidence"]],
        ["Causation is tested with a controlled experiment", ["experiment", "a/b", "randomi", "control group"]]],
        "Correlation means two variables tend to move together. It does not show that one causes the other: a third factor may drive both, the direction may be the reverse, or it may be chance. Ice cream sales and drowning rise together because of summer heat. To claim causation I would run a randomised experiment such as an A/B test, or use careful methods that control for confounders."),
    Q("Statistics", "medium", "How would you design an A/B test for a new checkout button?", [
        ["State the metric and hypothesis before starting", ["metric", "hypothesis", "conversion"]],
        ["Randomly split users into control and treatment", ["random", "control", "two groups", "split", "variant"]],
        ["Decide sample size and duration, then test for significance", ["sample size", "power", "duration", "significan", "p-value", "how long"]]],
        "I would fix the goal metric, say checkout conversion, and write the hypothesis first. Then randomly assign users to the old button or the new one, keeping each user in the same group. From the baseline rate and the smallest lift worth detecting I would calculate sample size, run for at least a full week or two, and only then test for significance. I would also watch guardrail metrics such as order value and errors."),
    Q("Statistics", "easy", "What is standard deviation, and what does a large one tell you?", [
        ["It measures spread of values around the mean", ["spread", "dispersion", "around the mean", "from the mean", "variab"]],
        ["It is the square root of variance, in the same units as the data", ["square root", "variance", "same unit"]],
        ["A large value means values are widely scattered and the mean is less typical", ["widely", "scattered", "far from", "less consistent", "more variation", "spread out"]]],
        "Standard deviation measures how far values typically are from the mean. It is the square root of the variance, so it is in the same units as the data. A large one means the values are widely scattered, so the average alone describes them poorly. For normally distributed data about 68 percent of values fall within one standard deviation and 95 percent within two."),

    // ---------- Data analysis ----------
    Q("Data analysis", "easy", "You receive a new dataset. What do you do before analysing it?", [
        ["Understand the question and what each column means", ["question", "column", "goal", "business", "meaning", "data dictionary"]],
        ["Check shape, types, missing values and duplicates", ["missing", "null", "duplicate", "data type", "shape"]],
        ["Look at distributions and outliers", ["outlier", "distribution", "summary statistic", "histogram", "describe", "visual"]]],
        "First I find out what question the data should answer and what each column means. Then I check the number of rows, data types, missing values, duplicates and impossible values. Next I look at summary statistics and plots to understand distributions and outliers. I write down each cleaning decision so the analysis can be repeated, and confirm surprising findings with whoever owns the data."),
    Q("Data analysis", "medium", "How do you handle missing values?", [
        ["First ask why the data is missing and how much", ["why", "random", "pattern", "how much", "percentage", "mcar", "mnar"]],
        ["Options: drop, impute with mean, median, mode or a model, or flag them", ["drop", "remove", "impute", "median", "mean", "mode", "flag"]],
        ["The choice can bias results, so check and document it", ["bias", "document", "affect", "compare", "impact"]]],
        "I start by asking how much is missing and why, because data missing at random is very different from data missing for a reason. Then I choose: drop rows if very few are affected, fill with the median or mode, use a model, or keep a separate missing flag when absence itself means something. Each choice can bias the result, so I compare outcomes and write down what I did."),
    Q("Data analysis", "medium", "Sales dropped 15 percent last month. How would you find out why?", [
        ["Confirm the drop is real: check data and compare with the right period", ["data issue", "tracking", "verify", "real", "seasonal", "same month", "last year", "compare"]],
        ["Break it down by region, product, channel or customer", ["region", "product", "channel", "segment", "customer", "break down", "drill"]],
        ["Split into price, volume or funnel steps and test possible causes", ["volume", "price", "funnel", "traffic", "conversion", "competitor", "stock", "campaign", "hypothes"]]],
        "First I check the drop is real: no tracking or data pipeline fault, and compare with the same month last year for seasonality. Then I break it down by region, product, channel and customer type to see where it is concentrated. Sales is traffic times conversion times order value, so I see which of those moved. Finally I test likely causes such as stock-outs, a price change, an ended campaign or a competitor, and report the finding with a suggested action."),
    Q("Data analysis", "medium", "In Python, how would you group a pandas DataFrame to get total revenue per city, highest first?", [
        ["Use groupby on the city column", ["groupby", "group by"]],
        ["Aggregate revenue with sum", ["sum", "agg"]],
        ["Sort in descending order", ["sort_values", "ascending=false", "ascending false", "descending", "nlargest"]]],
        "df.groupby('city')['revenue'].sum().sort_values(ascending=False). groupby splits the rows by city, sum adds the revenue inside each group, and sort_values with ascending=False puts the highest city first. I would add reset_index if I want a normal DataFrame for plotting or merging."),

    // ---------- Excel and BI ----------
    Q("Excel and BI", "easy", "What is a pivot table and when do you use it?", [
        ["It summarises large data by grouping rows and columns", ["summar", "group", "aggregate"]],
        ["You drag fields into rows, columns, values and filters", ["rows", "columns", "values", "filter", "drag"]],
        ["A use such as sales by region and month", ["sales", "region", "month", "example", "category"]]],
        "A pivot table summarises a large table without formulas. You drag fields into rows, columns, values and filters, and it groups and aggregates the data, for example total sales by region for each month. I use it for quick exploration and for checking numbers before building a dashboard."),
    Q("Excel and BI", "easy", "Compare VLOOKUP with INDEX-MATCH or XLOOKUP.", [
        ["VLOOKUP only looks to the right of the lookup column", ["right", "leftmost", "first column", "left side", "cannot look left"]],
        ["VLOOKUP's column number breaks when columns are inserted", ["column number", "insert", "break", "index number", "hard-coded"]],
        ["INDEX-MATCH or XLOOKUP looks in any direction and is safer", ["any direction", "left", "flexible", "exact match", "safer", "xlookup"]]],
        "VLOOKUP searches the first column of a range and returns a value to its right using a column number, so it cannot look left and breaks if someone inserts a column. INDEX-MATCH and XLOOKUP take the lookup and return ranges separately, work in any direction and survive inserted columns. XLOOKUP also defaults to exact match and lets you set a value for when nothing is found."),
    Q("Excel and BI", "medium", "How do you decide which chart to use?", [
        ["Start from the message or comparison you want to show", ["message", "question", "audience", "what you want", "purpose", "comparison"]],
        ["Line for trends over time, bar for categories", ["line", "bar", "trend", "over time", "categor"]],
        ["Scatter or histogram for relationships and distributions, and avoid clutter", ["scatter", "histogram", "distribution", "relationship", "pie", "clutter", "simple"]]],
        "I start with the message the reader needs. For change over time I use a line chart, for comparing categories a sorted bar chart, for the relationship between two numbers a scatter plot, and for a distribution a histogram. I avoid pie charts with many slices and 3D effects, label axes clearly and put the takeaway in the title."),
    Q("Excel and BI", "medium", "In Power BI, what is the difference between a measure and a calculated column?", [
        ["A calculated column is computed row by row and stored", ["row by row", "each row", "stored", "row context", "memory"]],
        ["A measure is calculated when used and responds to filters", ["filter", "on the fly", "when used", "aggregat", "context", "dynamic"]],
        ["Use measures for totals and ratios", ["total", "ratio", "percentage", "sum", "average", "kpi"]]],
        "A calculated column is computed row by row when the data refreshes and is stored in the model, so it uses memory and is useful for slicing. A measure is calculated at query time in the current filter context, so it changes as the user clicks slicers. I use measures for totals, ratios and KPIs, and columns only when I need the value on each row."),

    // ---------- Embedded systems ----------
    Q("Embedded systems", "easy", "Why is the volatile keyword used in embedded C?", [
        ["It tells the compiler the value can change outside the program flow", ["change", "outside", "unexpected", "compiler"]],
        ["The compiler must not optimise away reads and writes", ["optimi", "cache", "every time", "re-read", "read from memory"]],
        ["Used for hardware registers and variables shared with interrupts", ["register", "interrupt", "isr", "memory-mapped", "shared"]]],
        "volatile tells the compiler that a variable can change in ways it cannot see, so every read and write must really happen and not be optimised away or cached in a register. It is needed for memory-mapped hardware registers, variables changed inside an interrupt service routine and variables shared between tasks. It does not make operations atomic, so shared multi-byte data still needs protection."),
    Q("Embedded systems", "medium", "What rules do you follow when writing an interrupt service routine?", [
        ["Keep it short and fast", ["short", "fast", "quick", "minimal"]],
        ["No blocking calls, delays or heavy functions such as printf", ["block", "delay", "printf", "malloc", "wait"]],
        ["Set a flag or queue data for the main loop or task, and clear the interrupt flag", ["flag", "queue", "defer", "main loop", "semaphore", "clear"]]],
        "An ISR should be short. I avoid delays, blocking calls, printf and dynamic memory inside it. I clear the interrupt source, grab the data, and set a volatile flag or push to a queue so the main loop or a task does the real work. Data shared with main code is protected by briefly disabling the interrupt or using atomic access."),
    Q("Embedded systems", "medium", "Compare UART, SPI and I2C. When would you pick each?", [
        ["UART is asynchronous with TX and RX, point to point", ["asynchronous", "baud", "tx", "rx", "no clock", "point to point"]],
        ["SPI is synchronous, fast, full duplex with a chip select per device", ["chip select", "full duplex", "mosi", "miso", "fast", "speed"]],
        ["I2C uses two wires with addresses and suits many slow devices", ["two wire", "address", "sda", "scl", "multiple device", "pull-up", "pull up"]]],
        "UART is asynchronous, uses TX and RX with an agreed baud rate, and suits debugging and GPS or Bluetooth modules. SPI is synchronous and full duplex with clock, MOSI, MISO and a chip select per device; it is fastest, so I use it for displays, flash and ADCs. I2C needs only SDA and SCL with pull-ups and addresses each device, so it suits several slow sensors on few pins."),
    Q("Embedded systems", "medium", "How do you set, clear and toggle a single bit in a register in C?", [
        ["Set with OR and a shifted 1", ["|=", "or with", "bitwise or", " or "]],
        ["Clear with AND and an inverted mask", ["&= ~", "&=~", "and with", "not of", "invert", "~"]],
        ["Toggle with XOR", ["^=", "xor", "exclusive"]]],
        "To set bit n: REG |= (1U << n). To clear it: REG &= ~(1U << n). To toggle it: REG ^= (1U << n). To test it: if (REG & (1U << n)). I use 1U to avoid signed shift problems, and remember that read-modify-write is not atomic, so if an interrupt touches the same register I use the hardware set and reset registers or disable interrupts briefly."),
    Q("Embedded systems", "hard", "What is priority inversion in an RTOS and how is it avoided?", [
        ["A high priority task waits on a resource held by a low priority task", ["low priority", "holds", "mutex", "resource", "lock"]],
        ["A medium priority task preempts the low one and delays the high one", ["medium", "preempt", "indefinit", "unbounded"]],
        ["Priority inheritance or priority ceiling solves it", ["inheritance", "ceiling", "raise the priority", "boost"]]],
        "Priority inversion happens when a high priority task waits for a mutex held by a low priority task, and a medium priority task preempts the low one, so the high one is delayed indefinitely. The fix is priority inheritance: the holder temporarily gets the waiter's priority until it releases the mutex. Priority ceiling is another option. Keeping critical sections short also helps. Mars Pathfinder is the well known example."),
    Q("Embedded systems", "medium", "Your microcontroller board resets randomly in the field. How do you debug it?", [
        ["Read the reset cause register", ["reset cause", "reset reason", "reset source", "status register"]],
        ["Check power: brown-out, noise, decoupling", ["brown", "power", "voltage", "noise", "decoupl", "capacitor", "oscilloscope"]],
        ["Check software: watchdog, stack overflow, bad pointers, add logging", ["watchdog", "stack", "pointer", "hard fault", "log", "overflow"]]],
        "I first read the reset cause register, which separates brown-out, watchdog, software and external resets. For power problems I watch the supply on an oscilloscope while loads switch and check decoupling. For watchdog or hard fault resets I look for blocking loops, stack overflow and bad pointers, and I store the fault address and a small log in non-volatile memory so the next field reset tells me where it happened."),
    Q("Embedded systems", "easy", "What is a watchdog timer and how should it be used?", [
        ["A hardware timer that resets the system if not refreshed", ["reset", "timer", "refresh", "kick", "feed"]],
        ["It recovers from hangs and infinite loops", ["hang", "stuck", "infinite loop", "freeze", "recover"]],
        ["Refresh it only when the system is really healthy, not inside a timer interrupt", ["healthy", "main loop", "all tasks", "not in", "interrupt", "check"]]],
        "A watchdog is an independent hardware timer that resets the microcontroller unless software refreshes it in time, so it recovers from hangs and endless loops. It should be refreshed only when the important parts of the program have proved they are running, for example from the main loop after all tasks check in. Refreshing it from a timer interrupt is a mistake, because the interrupt can keep firing while the program is stuck."),
];

module.exports = { ROLE_QUESTIONS };
