import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { BookingPage } from '@/pages/BookingPage';
import { LandingPage } from '@/pages/LandingPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/book" element={<BookingPage />} />
      </Routes>
    </BrowserRouter>
  );
}
