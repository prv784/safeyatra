import ChangePasswordCard from '../components/ChangePasswordCard.jsx';
import { PageHeader } from '../components/ui.jsx';

export default function ChangePasswordPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Change password" text="Update your account password to keep your account secure." />
      <ChangePasswordCard />
    </div>
  );
}
