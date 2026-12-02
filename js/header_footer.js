//$(document).ready(function () {
//    $('#header').load('../component/header.html', function (response, status, xhr) {
//        if (status == "error") {
//            console.log("Lỗi load file: " + xhr.status + " " + xhr.statusText);
//            return;
//        }
//
//        const token = localStorage.getItem("accessToken");
//        const dropdown1 = document.getElementById("dropdown_1");
//        const dropdown2 = document.getElementById("dropdown_2");
//
//        if (!token || token === "") {
//            dropdown1?.classList.remove("d-none");
//            dropdown2?.classList.add("d-none");
//        } else {
//            dropdown2?.classList.remove("d-none");
//            dropdown1?.classList.add("d-none");
//        }
//    });
//
//    $('#footer').load('../component/footer.html', function (response, status, xhr) {
//        if (status == "error") {
//            console.log("Lỗi load file: " + xhr.status + " " + xhr.statusText);
//        }
//    });
//});

function updateHeaderAuthState() {
    const token = localStorage.getItem("accessToken");
    const dropdown1 = document.getElementById("dropdown_1");
    const dropdown2 = document.getElementById("dropdown_2");

    if (!dropdown1 || !dropdown2) return;

    if (!token || token === "") {
        dropdown1.classList.remove("d-none");
        dropdown2.classList.add("d-none");
    } else {
        dropdown2.classList.remove("d-none");
        dropdown1.classList.add("d-none");
    }
}

$(document).ready(function () {
    $('#header').load('../Booking-Management-Frontend/component/header.html', function (response, status, xhr) {
        if (status == "error") {
            console.log("Lỗi load file: " + xhr.status + " " + xhr.statusText);
            return;
        }
        updateHeaderAuthState();
    });

    $('#footer').load('../Booking-Management-Frontend/component/footer.html', function (response, status, xhr) {
        if (status == "error") {
            console.log("Lỗi load file: " + xhr.status + " " + xhr.statusText);
        }
    });
});