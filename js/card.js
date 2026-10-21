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
        const response = await fetch(`${urlBE}/products?page=${page}`);

        if (!response.ok) {
            throw new Error(`GET lỗi: ${response.status}`);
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
        const response = await fetch(`${urlBE}/products/${id}`);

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

let ordered = false;
let orderId = Number(JSON.parse(localStorage.getItem("orderId"))) || 0;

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
            let response = await fetch(`${urlBE}/orders`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(orderData)
            });

            if (!response.ok) throw new Error(`Thêm thất bại: ${response.status}`);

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

        response = await fetch(`${urlBE}/orderDetails`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(orderDetailData)
        });

        let data = await response.json();
        let orderDetailId = data.id;
        cart.push({ "id": orderDetailId, "num": 1 });
        localStorage.setItem("cart", JSON.stringify(cart));

        showInfoModal("Đã thêm vào giỏ hàng", "OK");

        if (!response.ok) throw new Error(`Thêm thất bại: ${response.status}`);
    }
}

// document.getElementById("xemGioHang").addEventListener("click", async () => {
//     console.log("Giỏ hàng hiện tại:", cart);

//     try {

//         const paginationEl = document.querySelector(".pagination");
//         paginationEl.classList.add("d-none");

//         const promises = cart.map(async (item) => {

//             let response = await fetch(`${urlBE}/orderDetails/${item.id}`);

//             if (!response.ok) {
//                 throw new Error(`Lỗi khi tải đơn hàng ID: ${item.id}`);
//             }

//             const orderDetail = await response.json();
//             const productId = orderDetail.productId;

//             response = await fetch(`${urlBE}/products/${productId}`);

//             if (!response.ok) {
//                 throw new Error(`Lỗi khi tải sản phẩm ID: ${productId}`);
//             }
//             const product = await response.json();

//             return {
//                 ...product,
//                 num: item.num
//             };
//         });

//         const productsData = await Promise.all(promises);

//         clearCards();

//         const productsList = productsData.content !== undefined ? productsData.content : productsData;

//         if (!productsList || productsList.length == 0) {
//             document.getElementById("info-search").innerText = `Không tìm thấy sản phẩm "${productName}"`;
//             paginationEl.classList.add("d-none");
//             return;
//         }

//         await renderCards(productsList);
//         console.log("Thông tin chi tiết kèm số lượng:", productsData);

//     } catch (error) {
//         console.error("Có lỗi xảy ra:", error);
//     }
// });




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
