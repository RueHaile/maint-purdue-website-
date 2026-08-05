import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import logo from '../assets/BechtelLogo.png'
import { btnSecondarySm } from '../styles/ui';

function AppBanner() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="bg-white shadow h-16 flex-shrink-0">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
                <Link to="/" className="flex items-center gap-2 text-gray-900 font-semibold text-lg min-w-0">
                    <img height={32} className="h-8 w-auto flex-shrink-0" src={logo} alt="" />
                    <span className="truncate">BIDC Equipment Tracking</span>
                </Link>
                <div className="flex items-center gap-3 flex-shrink-0">
                    {user && (
                        <Link to={`/users/${user.id}`} className="text-sm text-gray-700 hover:text-indigo-600 hidden sm:inline">
                            {user.email}
                        </Link>
                    )}
                    <button type="button" onClick={handleLogout} className={btnSecondarySm}>
                        Logout
                    </button>
                </div>
            </div>
        </div>
    );
}

export default AppBanner;