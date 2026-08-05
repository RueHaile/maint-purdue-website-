import { Link } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import { card, muted } from '../styles/ui';

interface SidebarLab {
    id: string;
    name: string;
}

interface SidebarProps {
    labs: SidebarLab[];
    selectedLabId?: string;
}

const navLinkCls = 'block px-2 py-1.5 rounded text-sm text-gray-700 hover:bg-gray-50 hover:text-indigo-600';
const navLinkActiveCls = 'block px-2 py-1.5 rounded text-sm font-medium text-indigo-600 border-l-2 border-indigo-600 bg-indigo-50';
const sectionTitleCls = 'px-2 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1';

// The primary nav — same on every page that uses it, so switching between
// Dashboard/Add/Edit never makes a link disappear. Route-specific "back to X"
// breadcrumbs on detail pages (Equipment, ConfigurationInfoPage, etc.) are a
// different, intentional pattern and don't use this component.
function Sidebar({ labs, selectedLabId }: SidebarProps) {
    const { user } = useAuth();

    return (
        <div className={`${card} w-full md:w-56 flex-shrink-0 flex flex-col gap-5`}>
            {user?.role === 'ADMIN' && (
                <nav className="flex flex-col gap-0.5">
                    <Link to="/add" className={navLinkCls}>Add</Link>
                    <Link to="/edit" className={navLinkCls}>Edit</Link>
                    <Link to="/settings" className={navLinkCls}>Settings</Link>
                </nav>
            )}

            <div>
                <div className={`flex items-center justify-between ${sectionTitleCls}`}>
                    <span>Labs</span>
                    {selectedLabId && (
                        <Link to="/" className="normal-case font-normal text-indigo-600 hover:text-indigo-700">
                            View All
                        </Link>
                    )}
                </div>
                <nav className="flex flex-col gap-0.5">
                    {labs.map((lab) => (
                        <Link key={lab.id} to={`/labs/${lab.id}`} className={lab.id === selectedLabId ? navLinkActiveCls : navLinkCls}>
                            {lab.name}
                        </Link>
                    ))}
                    {labs.length === 0 && <p className={`${muted} px-2`}>No labs yet.</p>}
                </nav>
            </div>

            {user?.role === 'ADMIN' && (
                <nav className="flex flex-col gap-0.5">
                    <Link to="/users" className={navLinkCls}>Users</Link>
                    <Link to="/applications" className={navLinkCls}>Applications</Link>
                </nav>
            )}

            {user?.role === 'STUDENT' && (
                <nav className="flex flex-col gap-0.5">
                    <Link to="/apply-peer-mentor" className={navLinkCls}>Apply to be Peer Mentor</Link>
                </nav>
            )}
        </div>
    );
}

export default Sidebar;
