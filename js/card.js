// Chạy ứng dụng khi DOM đã sẵn sàng
document.addEventListener("DOMContentLoaded", () => {
    loadCards(0);
});

// Lắng nghe sự kiện click chuyển trang pagination
document.addEventListener("click", async (e) => {
    const link = e.target.closest(".page-link");
    if (!link) return;

    e.preventDefault();
    const page = Number(link.dataset.page);
    await loadCards(page);
});




// Tải danh sách sản phẩm từ server
async function loadCards(page) {
    try {
        let accessToken = localStorage.getItem('accessToken');

        const response = await fetch(`${urlBE}/products?page=${page}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Lỗi khi gọi API hoặc Token hết hạn!');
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
        let accessToken = localStorage.getItem('accessToken');
        const response = await fetch(`${urlBE}/products/${id}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            console.log("Lỗi không lấy được chi tiết");
        } else {
            const cardData = await response.json();
            console.log("detail card: ", cardData);
            return cardData;
        }

    } catch (error) {
        console.error("Lỗi: ", error);
    }
}

let orderId = Number(JSON.parse(localStorage.getItem("orderId"))) || 0;
let ordered = orderId > 0;

// Add cart
let cart = JSON.parse(localStorage.getItem("cart")) || [];

async function addButton(id) {
    console.log("addButton")
    if (id != undefined) {

        if (!ordered) {
            const userObj = JSON.parse(localStorage.getItem("user"));
            const customerId = userObj?.id || "";

            const orderData = {
                customerId: customerId,
                status: "pending",
                orderDate: new Date(),
                shippedDate: new Date(),
                shippingFee: 0,
                paymentMethod: "none"
            }
            let accessToken = localStorage.getItem('accessToken');
            let response = await fetch(`${urlBE}/orders`, {
                method: "POST",
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });

            if (!response.ok) throw new Error(`Thêm thất bại: ${response.status}`);
            if (response.status === 403) {
                transPage("component/forbiden.html");
            }

            const data = await response.json();
            orderId = data.id;
            localStorage.setItem("orderId", JSON.stringify(orderId));
            ordered = true;
        }

        let orderDetailData = {
            orderId: orderId,
            productId: id,
            quantity: 1,
            unitPrice: 1,
            discount: 0
        }

        let accessToken = localStorage.getItem('accessToken');
        response = await fetch(`${urlBE}/orderDetails`, {
            method: "POST",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderDetailData)
        });

        let data = await response.json();
        let orderDetailId = data.id;
        cart.push({ "id": orderDetailId, "num": 1 });
        localStorage.setItem("cart", JSON.stringify(cart));

        showInfoModal("Đã thêm vào giỏ hàng", "OK");

        if (!response.ok) throw new Error(`Thêm thất bại: ${response.status}`);
        if (response.status === 403) {
            transPage("component/forbiden.html");
        }
    }
}

// Hiển thị danh sách các thẻ ra màn hình
async function renderCards(cards) {
    $.get("../component/card.html", function (cardTemplate) {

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

// Hiển thị thanh phân trang
function renderPagination(totalPages, currentPage) {
    const pagination = document.querySelector(".pagination");
    if (!pagination) return;

    let html = "";
    for (let p = 0; p < totalPages; p++) {
        html += `
            <li class="page-item ${p === currentPage ? "active" : ""}">
                <a class="page-link" href="#" data-page="${p}">
                    ${p + 1}
                </a>
            </li>
        `;
    }
    pagination.innerHTML = html;
}




// Xóa các thẻ cũ trước khi load trang mới
function clearCards() {
    document
        .querySelectorAll(".card-container")
        .forEach(container => container.remove());
}
