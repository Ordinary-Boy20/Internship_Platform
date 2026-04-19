export const getDeadlineStatus = (deadline) => {
    const now = new Date();
    const end = new Date(deadline);

    const diffTime = end - now;
    const diffDays = Math.ceil(diffTime / (1000* 60*60*24));


    if(diffDays < 0) return {
        Text: "Expired",
        type: "expired"
    } 

    if(diffDays === 0) return {
        Text: "Closing Today",
        type: "urgent"
    } 

    if(diffDays <= 2) return {
        Text: ` ${diffDays} day(s) left`,
        type: "warning"
    }

    return {
        Text: ` ${diffDays} day(s) left`,
        type: "normal"
    }
}