import { useEffect, useState } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import axios from 'axios';
import AppBanner from '../components/AppBanner';
import { useAuth } from '../context/authContext';
import { pageShell, card, h2, muted } from '../styles/ui';

interface EquipmentDetails {
    id: string;
    name: string;
    labId: string;
}

function QRLanding() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const { user } = useAuth();
    const [eq, setEq] = useState<EquipmentDetails | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!equipmentId) return;
        axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.name || 'Equipment'} - Scan`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading...</div>;
    if (!eq) return <div className="min-h-screen flex items-center justify-center text-red-600">Equipment not found.</div>;

    // Students scanning the QR code go straight to reporting an incident —
    // they can file a report but can't log maintenance work or change the
    // equipment's status (both of those stay staff-only, enforced server-side).
    if (user?.role === 'STUDENT') {
        return <Navigate to={`/reportIncident/${equipmentId}`} replace />;
    }

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>
            <div className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
                <div className={card}>
                    <h2 className={h2}>{eq.name}</h2>
                    <p className={`${muted} mt-1 mb-4`}>What would you like to do for this equipment?</p>
                    <div className="flex gap-4">
                        <Link
                            to={`/addMaintenanceLog/${equipmentId}`}
                            className="flex-1 flex flex-col items-center gap-2 py-8 px-5 rounded-lg border border-gray-200 hover:border-indigo-600 hover:bg-indigo-50 transition-colors font-semibold text-gray-900"
                        >
                            <span className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center">1</span>
                            <span>Add Maintenance Log</span>
                        </Link>
                        <Link
                            to={`/reportIncident/${equipmentId}`}
                            className="flex-1 flex flex-col items-center gap-2 py-8 px-5 rounded-lg border border-gray-200 hover:border-indigo-600 hover:bg-indigo-50 transition-colors font-semibold text-gray-900"
                        >
                            <span className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center">2</span>
                            <span>Report Incident</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default QRLanding;
