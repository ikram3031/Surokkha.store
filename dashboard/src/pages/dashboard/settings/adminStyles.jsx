import AppearanceTab from './AppearanceTab';
import { PageHeader } from '@/components/ui/page-header';

// Appearance settings page for the signed-in user's dashboard colour and corner style
const AdminStylesPage = () => (
  <div className="page-container flex-1 space-y-3 p-2 sm:p-3 md:p-4">
    <PageHeader back={false} title="Appearance" />
    <AppearanceTab />
  </div>
);

export default AdminStylesPage;
