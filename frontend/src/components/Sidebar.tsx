import { Link } from 'react-router-dom';
import { useAuth } from '../context/authContext';

interface SidebarLab {
    id: string;
    name: string;
}

interface SidebarProps {
    labs: SidebarLab[];
    selectedLabId?: string;
}

// The primary nav — same on every page that uses it, so switching between
// Dashboard/Add/Edit never makes a link disappear. Route-specific "back to X"
// breadcrumbs on detail pages (Equipment, ConfigurationInfoPage, etc.) are a
// different, intentional pattern and don't use this component.
function Sidebar({ labs, selectedLabId }: SidebarProps) {
    const { user } = useAuth();

    return (
        <div className="sidebar-left">
            {user?.role === 'ADMIN' && (
                <table>
                    <thead>
                        <tr>
                            <th>
                                <Link to="/add"> Add </Link>
                            </th>
                        </tr>
                        <tr>
                            <th>
                                <Link to="/edit"> Edit </Link>
                            </th>
                        </tr>
                        <tr>
                            <th>
                                <Link to="/settings"> Settings </Link>
                            </th>
                        </tr>
                    </thead>
                </table>
            )}

            <table>
                <thead>
                    <tr>
                        <th>
                            Labs
                            {selectedLabId && (
                                <Link to="/" style={{ marginLeft: '10px', fontSize: '0.8rem', fontWeight: 'normal' }}>
                                    (View All)
                                </Link>
                            )}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {labs.map((lab) => (
                        <tr key={lab.id} className={lab.id === selectedLabId ? 'selected-lab-row' : ''}>
                            <td>
                                <Link to={`/labs/${lab.id}`}>{lab.name}</Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {user?.role === 'ADMIN' && (
                <table>
                    <thead>
                        <tr>
                            <th>
                                <Link to="/users">Users</Link>
                            </th>
                        </tr>
                        <tr>
                            <th>
                                <Link to="/applications">Applications</Link>
                            </th>
                        </tr>
                    </thead>
                </table>
            )}

            {user?.role === 'STUDENT' && (
                <table>
                    <thead>
                        <tr>
                            <th>
                                <Link to="/apply-peer-mentor">Apply to be Peer Mentor</Link>
                            </th>
                        </tr>
                    </thead>
                </table>
            )}
        </div>
    );
}

export default Sidebar;
