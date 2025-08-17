// script.js (ES Module Firebase)
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  getDocs,
  addDoc,
  deleteDoc,
  doc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/9.22.2/firebase-firestore.js";

// ======= CONFIG FIREBASE ==========
const firebaseConfig = {
  apiKey: "AIzaSyAzd2XfZJTx2ZOoam3D6vsEFcPr9dov4lo",
  authDomain: "demo2hongvan.firebaseapp.com",
  projectId: "demo2hongvan",
  storageBucket: "demo2hongvan.appspot.com",
  messagingSenderId: "123806083304",
  appId: "1:123806083304:web:0898996c0f4e063c19103e"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

// ======= BIẾN ==========
let products = [];
let cart = [];
let currentUser = null;
let currentDetailIndex = null;

// ======== NAVIGATION ==========
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(page => {
    page.classList.toggle('active', page.id === pageId);
    page.classList.toggle('hidden', page.id !== pageId);
  });
  if (pageId === 'orders') renderOrders();
}
window.showPage = showPage;

// ======== AUTH ==========
function openLogin() {
  document.getElementById('authModal').classList.remove('hidden');
  document.getElementById('loginForm').classList.remove('hidden');
  document.getElementById('registerForm').classList.add('hidden');
}
window.openLogin = openLogin;

document.getElementById('closeAuth').onclick = () => {
  document.getElementById('authModal').classList.add('hidden');
};

document.getElementById('showRegister').onclick = () => {
  document.getElementById('loginForm').classList.add('hidden');
  document.getElementById('registerForm').classList.remove('hidden');
};

document.getElementById('showLogin').onclick = () => {
  document.getElementById('registerForm').classList.add('hidden');
  document.getElementById('loginForm').classList.remove('hidden');
};

// ======== ĐĂNG NHẬP / ĐĂNG KÝ EMAIL ==========
document.querySelector("#registerForm form").onsubmit = async function(e){
  e.preventDefault();
  const username = document.getElementById("newUsername").value.trim();
  const email = document.getElementById("newEmail").value.trim();
  const password = document.getElementById("newPassword").value.trim();
  const confirm = document.getElementById("confirmPassword").value.trim();
  if (!username || !email || !password || !confirm) return alert("Vui lòng điền đầy đủ thông tin!");
  if (password !== confirm) return alert("Mật khẩu xác nhận không khớp!");
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    currentUser = { uid: userCredential.user.uid, username, role: 'user' };
    await addDoc(collection(db, "users"), currentUser);
    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    updateNavbarForUser();
    alert("Đăng ký thành công!");
    document.getElementById("showLogin").click();
  } catch(err){
    console.error(err);
    alert("Đăng ký thất bại! " + err.message);
  }
};

document.querySelector("#loginForm form").onsubmit = async function(e){
  e.preventDefault();
  const email = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  if (!email || !password) return alert("Vui lòng nhập đầy đủ!");
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    // Lấy username & role từ Firestore
    const usersSnap = await getDocs(collection(db, "users"));
    const found = usersSnap.docs.map(d => d.data()).find(u => u.uid === userCredential.user.uid);
    currentUser = found || { uid: userCredential.user.uid, username: email, role: 'user' };
    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    updateNavbarForUser();
    document.getElementById("authModal").classList.add("hidden");
    alert(`Chào ${currentUser.username}!`);
  } catch(err){
    console.error(err);
    alert("Đăng nhập thất bại! " + err.message);
  }
};

// ======== ĐĂNG NHẬP GOOGLE ==========
function loginWithGoogle() {
  signInWithPopup(auth, provider)
    .then(async (result) => {
      const user = result.user;
      const username = user.displayName || user.email;
      const role = username.toLowerCase() === "admin" ? "admin" : "user";
      // Lưu Firestore nếu chưa có
      const usersSnap = await getDocs(collection(db, "users"));
      if (!usersSnap.docs.find(d => d.data().uid === user.uid)) {
        await addDoc(collection(db, "users"), { uid: user.uid, username, role });
      }
      currentUser = { uid: user.uid, username, role };
      localStorage.setItem("currentUser", JSON.stringify(currentUser));
      updateNavbarForUser();
      document.getElementById("authModal").classList.add("hidden");
      alert(`Chào ${username}!`);
    })
    .catch(err => {
      console.error(err);
      alert("Đăng nhập Google thất bại!");
    });
}
window.loginWithGoogle = loginWithGoogle;

// ======== LOGOUT ==========
function logoutUser() {
  signOut(auth).catch(console.error);
  currentUser = null;
  localStorage.removeItem("currentUser");
  updateNavbarForUser();
}
window.logoutUser = logoutUser;

// ======== UPDATE NAVBAR ==========
function updateNavbarForUser() {
  const loginBtn = document.getElementById("login-btn");
  const adminSection = document.getElementById("admin");
  const current = JSON.parse(localStorage.getItem("currentUser"));
  if (current) {
    currentUser = current.username;
    loginBtn.innerHTML = `${current.username} | Đăng xuất`;
    loginBtn.onclick = logoutUser;
    if (adminSection) adminSection.style.display = current.role === 'admin' ? 'block' : 'none';
  } else {
    loginBtn.innerHTML = "Đăng nhập/Đăng ký";
    loginBtn.onclick = openLogin;
    if (adminSection) adminSection.style.display = 'none';
  }
}

// ======== PRODUCTS ==========
async function fetchProducts() {
  try {
    const snap = await getDocs(collection(db, "products"));
    products = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderProducts();
    renderAdminProducts();
  } catch(err){
    console.error(err);
  }
}

function renderProducts() {
  const container = document.getElementById("product-list");
  container.innerHTML = "";
  products.forEach((p, index) => {
    const div = document.createElement("div");
    div.className = "product-item";
    div.innerHTML = `
      <img src="${p.image}" alt="${p.name}">
      <h3>${p.name}</h3>
      <p>${p.description}</p>
      <p><b>${Number(p.price).toLocaleString()}₫</b></p>
      <button onclick="viewDetail(${index})">Xem chi tiết</button>
      <button onclick="addToCart(${index})">Thêm vào giỏ</button>
    `;
    container.appendChild(div);
  });
}
window.fetchProducts = fetchProducts;

// ======== ADMIN PRODUCTS ==========
async function addProduct(e){
  e.preventDefault();
  const name = document.getElementById("admin-name").value.trim();
  const desc = document.getElementById("admin-desc").value.trim();
  const price = document.getElementById("admin-price").value.trim();
  const image = document.getElementById("admin-image").value.trim();
  if (!name || !desc || !price || !image) return alert("Vui lòng nhập đầy đủ thông tin");

  try {
    await addDoc(collection(db,"products"),{name, description: desc, price, image});
    alert("Thêm sản phẩm thành công!");
    fetchProducts();
    document.querySelector("#admin-section form").reset();
  } catch(err){
    console.error(err);
    alert("Lỗi khi thêm sản phẩm!");
  }
}
window.addProduct = addProduct;

async function deleteProduct(id){
  if(!confirm("Xoá sản phẩm này?")) return;
  try {
    await deleteDoc(doc(db,"products",id));
    alert("Đã xoá sản phẩm");
    fetchProducts();
  } catch(err){
    console.error(err);
    alert("Lỗi xoá sản phẩm!");
  }
}

function renderAdminProducts(){
  const adminList = document.getElementById('admin-product-list');
  adminList.innerHTML = '';
  products.forEach(p => {
    const div = document.createElement('div');
    div.className = 'admin-product-item';
    div.innerHTML = `
      <img src="${p.image}" style="max-width:100px; border-radius:8px"><br>
      <strong>${p.name}</strong><br>
      <em>${p.description}</em><br>
      <span>${Number(p.price).toLocaleString()}₫</span><br>
      <button onclick="deleteProduct('${p.id}')">Xoá sản phẩm</button>
    `;
    adminList.appendChild(div);
  });
}
window.renderAdminProducts = renderAdminProducts;

// ======== CART ==========
function addToCart(index){
  const productToAdd = products[index];
  const existing = cart.find(item=>item.product.id===productToAdd.id);
  if(existing) existing.quantity += 1;
  else cart.push({product: productToAdd, quantity: 1});
  updateCart();
}
window.addToCart = addToCart;

function updateCart(){
  const cartList = document.getElementById("cart-list");
  cartList.innerHTML = "";
  let total = 0;
  cart.forEach((item,i)=>{
    total += Number(item.product.price)*item.quantity;
    cartList.innerHTML += `
      <div class="cart-item-card">
        <div class="cart-item-left">
          <img src="${item.product.image}" alt="${item.product.name}" class="product-image">
          <div class="product-info">
            <h4 class="product-name">${item.product.name}</h4>
            <p class="product-price">${Number(item.product.price).toLocaleString()}₫</p>
          </div>
        </div>
        <div class="cart-item-right">
          <div class="quantity-control">
            <button class="quantity-btn decrease" onclick="decreaseQuantity(${i})">-</button>
            <span class="quantity-value">${item.quantity}</span>
            <button class="quantity-btn increase" onclick="increaseQuantity(${i})">+</button>
          </div>
          <button class="remove-btn" onclick="removeCart(${i})">Xóa</button>
        </div>
      </div>
    `;
  });
  document.getElementById("total").innerText = `Tổng tiền: ${total.toLocaleString()}₫`;
}
window.updateCart = updateCart;

function increaseQuantity(i){ cart[i].quantity += 1; updateCart(); }
function decreaseQuantity(i){ if(cart[i].quantity>1) cart[i].quantity-=1; else removeCart(i); updateCart(); }
function removeCart(i){ cart.splice(i,1); updateCart(); }
window.increaseQuantity = increaseQuantity;
window.decreaseQuantity = decreaseQuantity;
window.removeCart = removeCart;

// ======== ORDERS ==========
async function checkout(){
  if(!cart.length) return alert("Giỏ hàng trống!");
  const address = document.getElementById("address").value.trim();
  if(!address) return alert("Vui lòng nhập địa chỉ giao hàng!");

  const user = JSON.parse(localStorage.getItem("currentUser")) || { username: "khách", role:"user" };
  const total = cart.reduce((s,item)=>s+Number(item.product.price)*item.quantity,0);
  const order = {
    username: user.username,
    uid: user.uid || "",
    date: new Date().toISOString(),
    address,
    items: cart.map(item=>({name:item.product.name, quantity:item.quantity})),
    total,
    status:"Đang xử lý"
  };
  try {
    await addDoc(collection(db,"orders"),order);
    alert("Đặt hàng thành công!");
    cart = [];
    updateCart();
    document.getElementById("address").value = "";
  } catch(err){
    console.error(err);
    alert("Lỗi khi đặt hàng!");
  }
}
window.checkout = checkout;

async function renderOrders(){
  const orderList = document.getElementById("order-list");
  const current = JSON.parse(localStorage.getItem("currentUser"));
  if(!current) { orderList.innerHTML="<p>Vui lòng đăng nhập để xem đơn hàng!</p>"; return; }
  try {
    const snap = await getDocs(collection(db,"orders"));
    let orders = snap.docs.map(d=>({id:d.id, ...d.data()}));
    const filtered = current.role==="admin"?orders:orders.filter(o=>o.uid===current.uid);

    if(!filtered.length){ orderList.innerHTML="<p>Không có đơn hàng nào.</p>"; return; }

    orderList.innerHTML="";
    filtered.forEach(order=>{
      const div = document.createElement("div");
      div.className="order-card";
      div.innerHTML=`
        <strong>Khách hàng:</strong> ${order.username}<br>
        <strong>Ngày đặt:</strong> ${new Date(order.date).toLocaleString()}<br>
        <strong>Sản phẩm:</strong>
        <ul>${order.items.map(i=>`<li>${i.name} x ${i.quantity}</li>`).join("")}</ul>
        <strong>Tổng tiền:</strong> ${Number(order.total).toLocaleString()}₫<br>
        <strong>Trạng thái:</strong> ${
          current.role==="admin"?
          `<select onchange="updateOrderStatus('${order.id}', this.value)">
            <option ${order.status==="Đang xử lý"?"selected":""}>Đang xử lý</option>
            <option ${order.status==="Đang giao"?"selected":""}>Đang giao</option>
            <option ${order.status==="Đã giao"?"selected":""}>Đã giao</option>
          </select>`: order.status
        }
        ${current.role==="admin"?`<br><button onclick="deleteOrder('${order.id}')">Xoá đơn hàng</button>`:""}
      `;
      orderList.appendChild(div);
    });
  } catch(err){ console.error(err); orderList.innerHTML="<p>Lỗi khi tải đơn hàng!</p>"; }
}
window.renderOrders = renderOrders;

async function deleteOrder(id){
  if(!confirm("Bạn có chắc chắn muốn xoá đơn hàng này?")) return;
  try {
    await deleteDoc(doc(db,"orders",id));
    renderOrders();
  } catch(err){ console.error(err); alert("Lỗi xoá đơn hàng!"); }
}
window.deleteOrder = deleteOrder;

async function updateOrderStatus(id, status){
  try {
    await updateDoc(doc(db,"orders",id), { status });
    renderOrders();
  } catch(err){ console.error(err); alert("Lỗi cập nhật trạng thái!"); }
}
window.updateOrderStatus = updateOrderStatus;

// ======== EXPORT CSV ==========
async function exportOrdersToCSV(){
  try{
    const snap = await getDocs(collection(db,"orders"));
    const orders = snap.docs.map(d=>d.data());
    if(!orders.length) return alert("Không có đơn hàng để xuất!");
    let csv = "Tên người dùng,Ngày đặt,Sản phẩm,Tổng tiền,Trạng thái\n";
    orders.forEach(o=>{
      const items = o.items.map(i=>`${i.name} x${i.quantity}`).join(" / ");
      csv += `${o.username},${new Date(o.date).toLocaleString()},"${items}",${Number(o.total).toLocaleString()}₫,${o.status}\n`;
    });
    const blob = new Blob([csv],{type:"text/csv;charset=utf-8;"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "don-hang.csv";
    link.click();
  } catch(err){ console.error(err); alert("Lỗi xuất CSV!"); }
}
window.exportOrdersToCSV = exportOrdersToCSV;

// ======== IMPORT SẢN PHẨM MẪU TỪ MOCKAPI NẾU FIRESTORE TRỐNG ==========
async function importProductsIfEmpty() {
  try {
    const snap = await getDocs(collection(db, "products"));
    if (snap.empty) {
      // Lấy sản phẩm từ MockAPI
      const res = await fetch('https://680e2d31c47cb8074d925038.mockapi.io/api/candyshop/products');
      const mockProducts = await res.json();
      // Thêm từng sản phẩm vào Firestore
      for (const p of mockProducts) {
        await addDoc(collection(db, "products"), {
          name: p.name,
          description: p.description,
          price: Number(p.price),
          image: p.image
        });
      }
      console.log("Đã import sản phẩm mẫu từ MockAPI vào Firestore!");
    }
  } catch(err) {
    console.error("Lỗi import sản phẩm:", err);
  }
}

//
window.onload = async () => {
  await importProductsIfEmpty(); // import nếu trống
  fetchProducts();
  updateNavbarForUser();
  renderOrders();
};
