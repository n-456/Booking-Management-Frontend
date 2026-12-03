document.addEventListener("click", (e) => {
    const signOutBtn = e.target.closest("#sign_out");
    if (!signOutBtn) return;

    e.preventDefault();
    console.log("Đã bấm đăng xuất");

    // if (typeof handleSignOut === "function") {
    //     handleSignOut();
    // }

    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    localStorage.removeItem("orderId");
    checkLoginState();
    transPage(appUrl("component/sign_in.html"));
});