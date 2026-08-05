import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import AddMaintenanceLogForm from '../components/AddMaintenanceLogForm';
import AppBanner from '../components/AppBanner';
import type { OperationStatus } from '../types/equipment';
import { pageShell, card } from '../styles/ui';

interface EquipmentSummary {
    id: string;
    name: string;
}

interface LabDetails {
    id: string;
    name: string;
    equipment: EquipmentSummary[];
}

interface EquipmentDetails {
    id: string;
    name: string;
    operationStatus: OperationStatus;
    labId: string;
    lab?: LabDetails;
}

function AddMaintenanceLog() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>();
    const [lab, setLab] = useState<LabDetails | null>();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!equipmentId) return;
        setLoading(true);
        axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                setLab(res.data.lab);
                document.title = `${res.data.name || 'Equipment'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading details...</div>;
    if (!eq || !equipmentId) return <div className="flex-1 flex items-center justify-center text-red-600">Equipment not found.</div>;

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
                <div className={`${card} flex flex-col gap-4`}>
                    {lab?.equipment && lab.equipment.length > 1 && (
                        <div>
                            <span className="block text-sm font-medium text-gray-700 mb-1">Change Equipment</span>
                            <div className="flex flex-col gap-1">
                                {lab.equipment.map((equipment) => (
                                    <Link key={equipment.id} to={`/addMaintenanceLog/${equipment.id}`} className="text-indigo-600 hover:text-indigo-700 text-sm">
                                        {equipment.name}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}

                    <AddMaintenanceLogForm equipmentId={equipmentId} />
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default AddMaintenanceLog;
