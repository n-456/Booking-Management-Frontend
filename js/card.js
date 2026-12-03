let cardOrderId = Number(localStorage.getItem("orderId")) || 0;
let cart = JSON.parse(localStorage.getItem("cart") || "[]");

function appUrl(path) {
  const cleanPath = String(path).replace(/^\/+/, "");
  const isGitHubRepo = window.location.pathname.startsWith("/Booking-Management-Frontend");
  const prefix = isGitHubRepo ? "/Booking-Management-Frontend/" : "/";
  return `${prefix}${cleanPath}`;
}

// Chạy ứng dụng khi DOM đã sẵn sàng
document.addEventListener("DOMContentLoaded", () => {
    loadCards(0);
});

//// Lắng nghe sự kiện click chuyển trang pagination
//document.addEventListener("click", async (e) => {
//    const link = e.target.closest(".page-link");
//    if (!link) return;
//
//    e.preventDefault();
//    const page = Number(link.dataset.page);
//    await loadCards(page);
//});

// Lắng nghe sự kiện click chuyển trang pagination
document.addEventListener("click", async (e) => {
    const link = e.target.closest(".page-link");
    if (!link || !link.dataset.page) return;

    e.preventDefault();
    if (link.closest(".page-item")?.classList.contains("disabled")) return;

    const page = Number(link.dataset.page);
    await loadCards(page);
});

// Tải danh sách sản phẩm từ server
async function loadCards(page) {
    try {
        const accessToken = localStorage.getItem("accessToken");

        const response = await fetch(`${urlBE}/products?page=${page}`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error("Lỗi khi gọi API hoặc Token hết hạn!");
        }

        const data = await response.json();

        clearCards();
        renderCards(data.content);
        renderPagination(data.totalPages, page);

    } catch (error) {
        console.error("Lỗi load cards:", error);
    }
}

// Lấy thông tin chi tiết của một thẻ
async function getDetail(id) {
    try {
        const accessToken = localStorage.getItem("accessToken");
        const response = await fetch(`${urlBE}/products/${id}`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${accessToken}`,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) {
            console.log("Lỗi không lấy được chi tiết");
            return null;
        }

        const cardData = await response.json();
        console.log("detail card: ", cardData);
        return cardData;

    } catch (error) {
        console.error("Lỗi: ", error);
        return null;
    }
}

// Thêm sản phẩm vào giỏ hàng (tạo đơn nếu chưa có orderId, sau đó thêm orderDetail)
async function addButton(id) {
    console.log("addButton");
    if (id === undefined || id === null) return;

    try {
        const accessToken = localStorage.getItem("accessToken");

        if (!cardOrderId || cardOrderId <= 0) {
            cardOrderId = Number(localStorage.getItem("orderId")) || 0;
        }

        if (!cardOrderId || cardOrderId <= 0) {
            const userObj = JSON.parse(localStorage.getItem("user") || "null");
            const customerId = userObj?.id ?? null;

            console.log("User object:", userObj);
            console.log("Customer ID:", customerId);

            const orderData = {
                customerId: customerId,
                status: "pending",
                orderDate: new Date(),
                shippedDate: new Date(),
                shippingFee: 0,
                paymentMethod: "none"
            };

            const orderRes = await fetch(`${urlBE}/orders`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${accessToken}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(orderData)
            });

            if (orderRes.status === 403) {
                transPage(appUrl("component/forbiden.html"));
                return;
            }
            if (!orderRes.ok) {
                throw new Error(`Tạo đơn thất bại: ${orderRes.status}`);
            }

            const createdOrder = await orderRes.json();
            cardOrderId = Number(createdOrder.id) || 0;
            localStorage.setItem("orderId", String(cardOrderId));
        }

        const params = new URLSearchParams({
            orderId: cardOrderId,
            productId: id,
            quantity: 1,
            discount: 0
        });

        const detailRes = await fetch(`${urlBE}/orderDetails?${params.toString()}`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${accessToken}`
            }
        });

        if (detailRes.status === 403) {
            transPage(appUrl("component/forbiden.html"));
            return;
        }
        if (!detailRes.ok) {
            throw new Error(`Thêm chi tiết đơn thất bại: ${detailRes.status}`);
        }

        const createdDetail = await detailRes.json();
        cart.push({ "id": createdDetail.id, "num": 1 });
        localStorage.setItem("cart", JSON.stringify(cart));

        showInfoModal("Đã thêm vào giỏ hàng", "OK");

    } catch (error) {
        console.error("Lỗi thêm giỏ hàng:", error);
    }
}

// Hiển thị danh sách các thẻ ra màn hình
async function renderCards(cards) {
    $.get(appUrl("component/card.html"), function (cardTemplate) {

        cards.forEach(function (cardItem) {
            const card = $(cardTemplate);

            card.find(".product-name").text(cardItem.name);
            card.find(".product-description").text(cardItem.description);
            card.find(".product-price").text(cardItem.cost);
            card.find(".product-image").attr("src", cardItem.img);

            card.find(".btn-detail").on("click", function () {
                addButton(cardItem.id);
            });

            $(".row1").append(card);
        });

    });
}

//// Hiển thị thanh phân trang
//function renderPagination(totalPages, currentPage) {
//    const pagination = document.querySelector(".pagination");
//    if (!pagination) return;
//
//    let html = "";
//    for (let p = 0; p < totalPages; p++) {
//        html += `
//            <li class="page-item ${p === currentPage ? "active" : ""}">
//                <a class="page-link" href="#" data-page="${p}">
//                    ${p + 1}
//                </a>
//            </li>
//        `;
//    }
//    pagination.innerHTML = html;
//}

// Hiển thị thanh phân trang (có nút đầu trang và cuối trang)
function renderPagination(totalPages, currentPage) {
    const pagination = document.querySelector(".pagination");
    if (!pagination) return;

    if (!totalPages || totalPages <= 0) {
        pagination.innerHTML = "";
        return;
    }

    const lastPage = Math.max(totalPages - 1, 0);

    let html = `
        <li class="page-item ${currentPage <= 0 ? "disabled" : ""}">
            <a class="page-link" href="#" aria-label="First" data-page="0">
                <span aria-hidden="true">&laquo;</span>
            </a>
        </li>
    `;

    for (let p = 0; p < totalPages; p++) {
        html += `
            <li class="page-item ${p === currentPage ? "active" : ""}">
                <a class="page-link" href="#" data-page="${p}">
                    ${p + 1}
                </a>
            </li>
        `;
    }

    html += `
        <li class="page-item ${currentPage >= lastPage ? "disabled" : ""}">
            <a class="page-link" href="#" aria-label="Last" data-page="${lastPage}">
                <span aria-hidden="true">&raquo;</span>
            </a>
        </li>
    `;

    pagination.innerHTML = html;
}

// Xóa các thẻ cũ trước khi load trang mới
function clearCards() {
    document
        .querySelectorAll(".card-container")
        .forEach(container => container.remove());
}