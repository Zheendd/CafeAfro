import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Domicilio from './pages/Domicilio';
import MenuQR from './pages/MenuQR';
import Admin from './pages/Admin';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Domicilio />} />
        <Route path="/menu" element={<MenuQR />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </BrowserRouter>
  );
}
