// ===== PAGE LOADER SCRIPT =====
window.addEventListener("load", () => {
    const loader = document.getElementById("page-loader");
    setTimeout(() => {
        loader.classList.add("fade");
    }, 300); // small delay for nice effect
});
