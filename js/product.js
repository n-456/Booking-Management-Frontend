// let urlBE = "https://booking-management-backend-kdwt.onrender.com";
// const urlBE = "http://localhost:8080";

const form = document.querySelector("#product-form");
const search = document.querySelector("#search");
const tbody = document.querySelector("tbody");
const modalEl = document.getElementById("productModal");
const paginationEl = document.getElementById("pagination");

let editMode = false;

function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

document.addEventListener("DOMContentLoaded", async () => {
    paginationEl.classList.add("d-none");

    try {
        document.getElementById("tbody").classList.add("d-none");
        await openModal();
        await loadProducts(0);

    } catch (error) {
        console.error("Lỗi khi tải sản phẩm:", error);
    }
});



// Chuyển trang khi bấm nút phân trang
document.addEventListener("click", async (e) => {
    const link = e.target.closest(".page-link");
    if (!link) return;

    e.preventDefault();
    const page = Number(link.dataset.page);

    removeActiveRow();
    const productName = document.querySelector("#search input").value;
    await loadProducts(page, productName);
});

// Chọn hoặc lắng nghe sự kiện click chung trên tbody
tbody.addEventListener("click", (e) => {
    const row = e.target.closest("tr");
    if (!row || row.id === "row-product-template") return;

    const deleteBtn = e.target.closest(".product-btn-delete");
    if (deleteBtn) {
        e.stopPropagation();
        const id = row.querySelector(".product-id").innerText;
        deleteButton(id, row);
        return;
    }

    const addBtn = e.target.closest(".product-btn-add");
    if (addBtn) {
        e.stopPropagation();
        const id = row.querySelector(".product-id").innerText;
        addButton(id, row);
        return;
    }

    removeActiveRow();
    row.classList.add("active-tr");
});

// Bấm nút Tất cả sản phẩm
document.getElementById("allProduct").addEventListener("click", () => {
    document.querySelector("#search input").value = "";
    loadProducts(0);
});

// Bấm nút mở modal Thêm sản phẩm
document.getElementById("addProduct").addEventListener("click", () => {
    editMode = false;
    form.reset();
    form.classList.remove("was-validated");
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
});

// Bấm nút mở modal Sửa sản phẩm
document.getElementById("updateProduct").addEventListener("click", (e) => {
    e.stopPropagation();
    const row = tbody.querySelector(".active-tr");

    if (!row) {
        showInfoModal("Vui lòng chọn sản phẩm cần sửa", "OK");
        return;
    }

    editMode = true;
    fillFormFromRow(row);
    form.classList.remove("was-validated");
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
});


// Submit Form
form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!form.checkValidity()) {
        form.classList.add("was-validated");
        return;
    }

    form.classList.remove("was-validated");
    const data = getFormData();

    if (editMode) {
        await updateProduct(data);
    } else {
        await addProduct(data);
    }
});



// Bấm nút search
search.addEventListener("submit", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const searchInput = document.querySelector("#search input");
    const productName = searchInput ? searchInput.value.trim() : "";
    removeActiveRow();
    await loadProducts(0, productName);
});


// Lấy danh sách sản phẩm
async function loadProducts(page, productName = "") {
    document.getElementById("info-search").innerText = "";
    document.querySelector("#search input").value = "";

    try {

        paginationEl.classList.add("d-none");
        document.getElementById("tbody").classList.add("d-none");
        await openModal();


        document.getElementById("info").innerText = "";

        let accessToken = localStorage.getItem('accessToken');
        const response = await fetch(`${urlBE}/products?page=${page}&name=${productName}`, {
            method: "GET",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });
        await closeModal();
        paginationEl.classList.remove("d-none");
        document.getElementById("tbody").classList.remove("d-none");

        if (response.status === 403) {
            transPage(appUrl("component/forbiden.html"));
            return;
        }
        if (!response.ok) throw new Error(`GET lỗi: ${response.status}`);

        const data = await response.json();

        clearProducts();

        const productsList = data.content !== undefined ? data.content : data;

        if (!productsList || productsList.length == 0) {
            document.getElementById("info-search").innerText = `Không tìm thấy sản phẩm "${productName}"`;
            paginationEl.classList.add("d-none");
            return;
        }

        renderProducts(productsList);

        if (data.totalPages !== undefined) {
            renderPagination(data.totalPages, page);
        } else {
            const pagination = document.querySelector(".pagination");
            if (pagination) pagination.innerHTML = ""; // Ẩn phân trang nếu tìm kiếm trả về danh sách phẳng
        }
    } catch (error) {
        console.error("Lỗi load products:", error);
    }
}



// Thêm sản phẩm
async function addProduct(productData) {
    paginationEl.classList.add("d-none");
    document.getElementById("tbody").classList.add("d-none");
    await openModal();

    try {
        let accessToken = localStorage.getItem('accessToken');
        const response = await fetch(`${urlBE}/products`, {
            method: "POST",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(productData)
        });

        if (response.status === 403) {
            transPage(appUrl("component/forbiden.html"));
            return;
        }
        if (!response.ok) throw new Error(`Thêm thất bại: ${response.status}`);

        const pageCount = document.querySelectorAll(".pagination .page-link").length;
        const targetPage = Math.max(pageCount - 2, 0);

        accessToken = localStorage.getItem('accessToken');
        const response2 = await fetch(`${urlBE}/products?page=${targetPage}`, {
            method: "GET",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            }
        });
        const data = await response2.json();
        if (data.numberOfElements != 0) {
            await loadProducts(targetPage);
        } else {
            await loadProducts(Math.max(pageCount - 3, 0));
        }

        // Đóng modal chứa form sau khi thêm thành công
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) {
            modalInstance.hide();
        }
    } catch (error) {
        console.error("Lỗi thêm:", error);
    } finally {
        await closeModal();
        paginationEl.classList.remove("d-none");
        document.getElementById("tbody").classList.remove("d-none");
    }
}

// Sửa sản phẩm
async function updateProduct(productData) {
    const row = tbody.querySelector(".active-tr");
    if (!row) {
        showInfoModal("Không tìm thấy sản phẩm", "OK");
        return;
    }

    const id = row.querySelector(".product-id").innerText;
    paginationEl.classList.add("d-none");
    document.getElementById("tbody").classList.add("d-none");
    await openModal();

    try {
        let accessToken = localStorage.getItem('accessToken');
        const response = await fetch(`${urlBE}/products/${id}`, {
            method: "PUT",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(productData)
        });

        if (response.status === 403) {
            transPage(appUrl("componetn/forbiden.html"));
            return;
        }
        if (!response.ok) throw new Error(`Sửa thất bại: ${response.status}`);

        updateRowUI(row, productData);

        // Đóng modal chứa form sau khi sửa thành công
        const modalInstance = bootstrap.Modal.getInstance(modalEl);
        if (modalInstance) {
            modalInstance.hide();
        }
    } catch (error) {
        console.error("Lỗi sửa:", error);
    } finally {
        await closeModal();
        paginationEl.classList.remove("d-none");
        document.getElementById("tbody").classList.remove("d-none");
    }
}

let isDeleting = false;

// Xóa sản phẩm
async function deleteProduct(id, row) {
    if (isDeleting) return;
    isDeleting = true;

    paginationEl.classList.add("d-none");
    document.getElementById("tbody").classList.add("d-none");
    await openModal();

    try {
        let accessToken = localStorage.getItem('accessToken');
        const response = await fetch(`${urlBE}/products/${id}`, {
            method: "DELETE",
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
            },
        });

        if (response.status === 403) {
            transPage(appUrl("component/forbiden.html"));
            return;
        }
        if (!response.ok) throw new Error(`Xóa thất bại: ${response.status}`);

        const activePageLink = document.querySelector(".pagination .page-item.active .page-link");
        const currentPage = activePageLink ? Number(activePageLink.dataset.page) : 0;
        await loadProducts(currentPage);
    } catch (error) {
        console.error("Lỗi xóa:", error);
    } finally {
        await closeModal();
        paginationEl.classList.remove("d-none");
        document.getElementById("tbody").classList.remove("d-none");
        isDeleting = false;
    }
}


// Bấm nút Xóa sản phẩm
document.getElementById("deleteProduct").addEventListener("click", () => {
    const row = tbody.querySelector(".active-tr");
    if (!row) {
        showInfoModal("Vui lòng chọn sản phẩm cần xóa", "OK");
        return;
    }

    showInfoModal(
        "Bạn có chắc chắn muốn xóa sản phẩm này không?",
        "Huỷ",
        "OK",
        async () => {
            const id = row.querySelector(".product-id").innerText;
            await deleteProduct(id, row);
        }
    );
});


function deleteButton(id, row) {
    showInfoModal(
        "Bạn có chắc chắn muốn xóa sản phẩm này không?",
        "Huỷ",
        "OK",
        async () => {
            await deleteProduct(id, row);
        }
    );
}

// Giỏ hàng
const cart = [];

function addButton(id, row) {
    if (id != undefined) {
        cart.push({ "id": id, "num": 1 });
    }
}

// Thêm sản phẩm vào giỏ hàng
async function addButton2(id, row) {
    try {
        if (id != undefined) {
            // const orderDetailData = {
            //     orderId: 1,
            //     productId: id,
            //     quantity: 1,
            //     unitPrice: 1,
            //     discount: 0
            // }
            // let accessToken = localStorage.getItem('accessToken');
            // const response = await fetch(`${urlBE}/orderDetails`, {
            //     method: "POST",
            //     headers: {
            //         'Authorization': `Bearer ${accessToken}`,
            //         'Content-Type': 'application/json'
            //     },
            //     body: JSON.stringify(orderDetailData)
            // });

            const orderDetailData = {
                orderId: 1,
                productId: id,
                quantity: 1,
                unitPrice: 1,
                discount: 0
            };

            let accessToken = localStorage.getItem('accessToken');

            let params = new URLSearchParams({
                orderId: orderDetailData.orderId,
                productId: orderDetailData.productId,
                quantity: orderDetailData.quantity,
                unitPrice: orderDetailData.unitPrice,
                discount: orderDetailData.discount
            });

            const response = await fetch(`${urlBE}/orderDetails?${params.toString()}`, {
                method: "POST",
                headers: {
                    'Authorization': `Bearer ${accessToken}`
                }
            });

            if (response.status === 403) {
                transPage(appUrl("component/forbiden.html"));
                return;
            }
            if (!response.ok) throw new Error(`Thêm thất bại: ${response.status}`);

            cart.push({ "id": id, "num": 1 });
            console.log(cart)
        }
    } catch (error) {
        console.error("Lỗi thêm:", error);
    }
}


document.getElementById("xemGioHang").addEventListener("click", async () => {
    console.log("Giỏ hàng hiện tại:", cart);

    try {

        paginationEl.classList.add("d-none");
        document.getElementById("tbody").classList.add("d-none");
        await openModal();
        document.getElementById("info").innerText = "";


        const promises = cart.map(async (item) => {
            let accessToken = localStorage.getItem('accessToken');
            const response = await fetch(`${urlBE}/products/${item.id}`, {
                method: "GET",
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
            });

            await closeModal();
            document.getElementById("tbody").classList.remove("d-none");

            if (response.status === 403) {
                transPage(appUrl("component/forbiden.html"));
                return;
            }
            if (!response.ok) {
                throw new Error(`Lỗi khi tải sản phẩm ID: ${item.id}`);
            }
            const product = await response.json();

            return {
                ...product,
                num: item.num
            };
        });

        const productsData = await Promise.all(promises);

        clearProducts();

        const productsList = productsData.content !== undefined ? productsData.content : productsData;

        if (!productsList || productsList.length == 0) {
            document.getElementById("info-search").innerText = `Không tìm thấy sản phẩm "${productName}"`;
            paginationEl.classList.add("d-none");
            return;
        }

        await renderProducts(productsList);
        console.log("Thông tin chi tiết kèm số lượng:", productsData);

    } catch (error) {
        console.error("Có lỗi xảy ra:", error);
    }
});

// Hiển thị sản phẩm vào Table
async function renderProducts(products) {
    const template = document.getElementById("row-product-template");

    products.forEach(product => {
        const row = template.cloneNode(true);
        row.removeAttribute("id");
        row.style.display = "";

        row.querySelector(".product-id").textContent = product.id;
        row.querySelector(".product-id").style.display = "none";
        row.querySelector(".product-name").textContent = product.name;
        row.querySelector(".product-category").textContent = product.category;
        row.querySelector(".product-unit-price").textContent = formatNumber(product.unitPrice);
        row.querySelector(".product-cost").textContent = formatNumber(product.cost);
        row.querySelector(".product-discontinued").textContent = product.discontinued ? "x" : "";
        row.querySelector(".product-stock").textContent = formatNumber(product.stock);

        const img = row.querySelector(".product-img");
        if (img) img.src = product.img;


        tbody.appendChild(row);
    });
}

// Hiển thị các nút bấm phân trang
async function renderPagination(totalPages, currentPage) {
    const pagination = document.querySelector(".pagination");
    if (!pagination) return;

    let html = "";

    html = `
        <li class="page-item">
            <a class="page-link" href="#" aria-label="First" data-page="0">
                <span aria-hidden="true">&laquo;</span>
            </a>
        </li>
    `;

    for (let p = 0; p < totalPages; p++) {
        html += `
            <li class="page-item ${p === currentPage ? "active" : ""}">
                <a class="page-link" href="#" data-page="${p}">${p + 1}</a>
            </li>
        `;
    }

    html += `
        <li class="page-item">
            <a class="page-link" href="#" aria-label="Last" data-page="${totalPages - 1}">
                <span aria-hidden="true">&raquo;</span>
            </a>
        </li>
    `;

    pagination.innerHTML = html;

}


// Cập nhật lại các cell trên một Row
function updateRowUI(row, productData) {
    row.querySelector(".product-name").textContent = productData.name;
    row.querySelector(".product-category").textContent = productData.category;
    row.querySelector(".product-unit-price").textContent = productData.unitPrice;
    row.querySelector(".product-cost").textContent = productData.cost;
    row.querySelector(".product-discontinued").textContent = productData.discontinued ? "x" : "";
    row.querySelector(".product-stock").textContent = productData.stock;

    const img = row.querySelector(".product-img");
    if (img) img.src = productData.img;
}



// Xóa bảng
function clearProducts() {
    document
        .querySelectorAll("tbody tr:not(#row-product-template)")
        .forEach(row => row.remove());
}

// Loại bỏ class active trên dòng
function removeActiveRow() {
    const row = tbody.querySelector(".active-tr");
    if (row) row.classList.remove("active-tr");
}

// Lấy dữ liệu từ Form
function getFormData() {
    return {
        name: document.getElementById("name").value,
        category: document.getElementById("category").value,
        unitPrice: document.getElementById("price").value,
        cost: document.getElementById("cost").value,
        discontinued: document.getElementById("discontinued").checked,
        stock: document.getElementById("stock").value,
        img: document.getElementById("img").value
    };
}

// Đổ dữ liệu từ Row vào Form
function fillFormFromRow(row) {
    document.getElementById("name").value = row.querySelector(".product-name").innerText;
    document.getElementById("category").value = row.querySelector(".product-category").innerText;
    document.getElementById("price").value = row.querySelector(".product-unit-price").innerText;
    document.getElementById("cost").value = row.querySelector(".product-cost").innerText;
    document.getElementById("discontinued").checked = row.querySelector(".product-discontinued").innerText.trim() === "x";
    document.getElementById("stock").value = row.querySelector(".product-stock").innerText;
    document.getElementById("img").value = "";
}