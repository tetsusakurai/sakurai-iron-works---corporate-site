import React from 'react';
import { createRoot } from 'react-dom/client';
import { AdminApp } from './AdminApp';

const el = document.getElementById('admin-root');
if (!el) throw new Error('admin-root not found');
createRoot(el).render(
  <React.StrictMode>
    <AdminApp />
  </React.StrictMode>
);