// Chrome's recordings have no length in their header, so the seek bar is dead until the browser is made to find the end
export const fixLength = (e) => {
    const a = e.currentTarget;
    if (a.duration !== Infinity && !Number.isNaN(a.duration)) return;
    const back = () => { a.removeEventListener("timeupdate", back); a.currentTime = 0; };
    a.addEventListener("timeupdate", back);
    a.currentTime = 1e7;
};
