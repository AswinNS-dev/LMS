import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { OrganizationModule } from './modules/organization';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <OrganizationModule />
    </BrowserRouter>
  );
};

export default App;
