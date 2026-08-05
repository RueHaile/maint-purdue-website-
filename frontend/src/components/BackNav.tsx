import { Link } from 'react-router-dom';
import { card } from '../styles/ui';

interface BackNavLink {
    to: string;
    label: string;
}

interface BackNavProps {
    links: BackNavLink[];
}

const linkCls = 'block px-2 py-1.5 rounded text-sm text-gray-700 hover:bg-gray-50 hover:text-indigo-600';

// The "back to X" breadcrumb sidebar used on detail pages (Equipment,
// ConfigurationInfoPage, UsersList, etc.) — a different, intentional pattern
// from the primary Sidebar nav, but sharing the same card visual language.
function BackNav({ links }: BackNavProps) {
    return (
        <div className={`${card} w-full md:w-56 flex-shrink-0 h-fit`}>
            <nav className="flex flex-col gap-0.5">
                {links.map((link) => (
                    <Link key={link.to} to={link.to} className={linkCls}>{link.label}</Link>
                ))}
            </nav>
        </div>
    );
}

export default BackNav;
