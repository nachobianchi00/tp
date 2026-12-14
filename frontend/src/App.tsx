import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Header from './component/header/header';
import Footer from './component/footer/footer';
import ScrollToTop from './component/scrollToTop/scrollToTop';
import ProductDetail from './page/productDetail/productDetail';
import Cart from './page/cart/cart';
import Checkout from './page/checkout/checkout';
import styles from './app.module.css';
import Home from './page/home/home';
import Categories from './page/categories/categories';
import Login from './page/login/login';
import Register from './page/register/register';
import { AuthProvider } from './context/authContext/authProvider';
import { useAuth } from './context/authContext/useAuth';
import Contact from './page/contact/contact';
import AboutUs from './page/aboutUs/aboutUs';
import ProtectedRoute from './component/protectedRoute/protectedRoute';
import CatalogProvider from './context/catalogContext/catalogProvider';
import Order from './page/order/order';
import MyAccount from './page/myAccount/myAccount';
import MyOrders from './page/myAccount/page/myOrders/myOrders';
import MyData from './page/myAccount/page/myData/myData';
import EditData from './page/myAccount/page/myData/editData';
import ChangePassword from './page/myAccount/page/myData/changePassword';
import DeleteAccount from './page/myAccount/page/myData/deleteAccount';
import AdminLayout from './page/admin/adminLayout';
import Admin from './page/admin/admin';
import Orders from './page/admin/page/orders/orders';
import OrderDetail from './page/admin/page/orders/orderDetail';
import AdminCategories from './page/admin/page/categories/categories';
import AdminCategoryForm from './page/admin/page/categories/categoryForm';
import AdminPayMethods from './page/admin/page/payMethods/payMethods';
import AdminPayMethodForm from './page/admin/page/payMethods/payMethodForm';
import AdminDeliveryMethods from './page/admin/page/deliveryMethods/deliveryMethods';
import AdminDeliveryMethodForm from './page/admin/page/deliveryMethods/deliveryMethodForm';
import AdminProducts from './page/admin/page/products/products';
import AdminProductForm from './page/admin/page/products/productForm';
import Admins from './page/admin/page/admins/admins';
import AdminForm from './page/admin/page/admins/adminForm';
import AdminClients from './page/admin/page/clients/clients';
import AdminClientDetail from './page/admin/page/clients/clientDetail';

// Layout de la tienda: Header + contenido + Footer. El admin NO pasa por acá.
function ClientLayout() {
  return (
    <div className={styles.app}>
      <Header />
      <main className={styles.main}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function CartRoute() {
  const { identity, checking } = useAuth();

  if (checking) return <p>Cargando.</p>;
  if (identity?.tipo === 'admin') return <Navigate to="/" replace />;

  return <Cart />;
}

function App() {
  return (
    <AuthProvider>
      <CatalogProvider>
        {/* sube al inicio de la página en cada navegación (tienda y admin) */}
        <ScrollToTop />
        <Routes>
          {/* ---------- Tienda (clientes) ---------- */}
          <Route element={<ClientLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/contacto" element={<Contact />} />
            <Route path="/sobre-nosotros" element={<AboutUs />} />
            <Route path="/producto/:id" element={<ProductDetail />} />
            <Route path="/carrito" element={<CartRoute />} />
            <Route path="/categorias" element={<Categories />} />
            <Route path="/login" element={<Login tipo="cliente" />} />
            <Route path="/registro" element={<Register />} />

            <Route element={<ProtectedRoute tipo="cliente" />}>
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/pedido/:id" element={<Order />} />
              <Route path="/mi-cuenta" element={<MyAccount />}>
                <Route index element={<Navigate to="pedidos" replace />} />
                <Route path="pedidos" element={<MyOrders />} />
                <Route path="datos" element={<MyData />} />
                <Route path="datos/editar" element={<EditData />} />
                <Route path="datos/contrasena" element={<ChangePassword />} />
                <Route path="datos/eliminar" element={<DeleteAccount />} />
              </Route>
            </Route>
          </Route>

          {/* ---------- Administración (sin Header ni Footer) ---------- */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="login" element={<Login tipo="admin" />} />
            <Route element={<ProtectedRoute tipo="admin" />}>
              <Route element={<Admin />}>
                <Route index element={<Navigate to="pedidos" replace />} />
                <Route path="pedidos" element={<Orders />} />
                <Route path="pedidos/:id" element={<OrderDetail />} />
                <Route path="categorias" element={<AdminCategories />} />
                <Route path="categorias/nueva" element={<AdminCategoryForm key="nueva" />} />
                <Route path="categorias/:id" element={<AdminCategoryForm key="editar" />} />
                <Route path="metodos-pago" element={<AdminPayMethods />} />
                <Route path="metodos-pago/nuevo" element={<AdminPayMethodForm key="nuevo" />} />
                <Route path="metodos-pago/:id" element={<AdminPayMethodForm key="editar" />} />
                <Route path="metodos-envio" element={<AdminDeliveryMethods />} />
                <Route path="metodos-envio/nuevo" element={<AdminDeliveryMethodForm key="nuevo" />} />
                <Route path="metodos-envio/:id" element={<AdminDeliveryMethodForm key="editar" />} />
                <Route path="productos" element={<AdminProducts />} />
                <Route path="productos/nuevo" element={<AdminProductForm key="nuevo" />} />
                <Route path="productos/:id" element={<AdminProductForm key="editar" />} />
                <Route path="clientes" element={<AdminClients />} />
                <Route path="clientes/:id" element={<AdminClientDetail />} />
                <Route path="administradores" element={<Admins />} />
                <Route path="administradores/nuevo" element={<AdminForm key="nuevo" />} />
                <Route path="administradores/:id" element={<AdminForm key="editar" />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </CatalogProvider>
    </AuthProvider>
  );
}

export default App;