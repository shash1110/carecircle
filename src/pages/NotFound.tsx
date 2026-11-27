import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Card, EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <Card>
      <EmptyState
        icon={<Compass size={26} />}
        title="Page not found"
        message="This page doesn’t exist or isn’t available in the current role."
        action={<Link to="/" className="btn-primary">Back to dashboard</Link>}
      />
    </Card>
  );
}
