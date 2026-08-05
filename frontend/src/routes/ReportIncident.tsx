import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/authContext';
import AppBanner from '../components/AppBanner';
import ReportIncidentForm from '../components/ReportIncidentForm';
import type { OperationStatus } from '../types/equipment';
import { pageShell, card, tableWrap, table, thead, thCls, tbodyDivide, tdCls, h2 } from '../styles/ui';

interface LabDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
}

interface EquipmentDetails {
    id: string;
    name: string;
    userDefinedDataFields: JSON;
    operationStatus: OperationStatus;
    createdAt: string;
    labId: string;
    lab?: LabDetails;
}

function ReportIncidentPage() {
    const { equipmentId } = useParams<{ equipmentId: string }>();
    const [eq, setEq] = useState<EquipmentDetails | null>();
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    useEffect(() => {
        if (!equipmentId) return;
        axios.get<EquipmentDetails>(`http://localhost:3000/api/addMaintenanceLog/${equipmentId}`)
            .then(res => {
                setEq(res.data);
                document.title = `${res.data.name || 'Incident Report'} - Details`;
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, [equipmentId]);

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading details...</div>;
    if (!eq || !equipmentId) return <div className="flex-1 flex items-center justify-center text-red-600">Equipment not found.</div>;

    const equipmentDetails = [
        { label: 'Equipment ID', value: eq.id },
        { label: 'System Registration', value: new Date(eq.createdAt).toLocaleString() },
    ];

    const labDetails = [
        { label: 'Lab Facility Name', value: eq.lab?.name || 'Loading facility metadata...' },
        { label: 'Associated Lab ID', value: eq.labId },
    ];

    return (
        <div className={pageShell}>
            {user && user.role !== 'STUDENT' &&
                <AppBanner></AppBanner>}

            <div className="flex-1 max-w-2xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-4">
                <div className={card}>
                    <h2 className={h2}>{eq.name} Incident Report</h2>
                </div>

                <div className="flex flex-col md:flex-row gap-4">
                    <div className={`${card} flex-1 min-w-0 ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th colSpan={2} className={thCls}>Equipment Details</th>
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                {equipmentDetails.map((row, idx) => (
                                    <tr key={`eq-${idx}`}>
                                        <td className={`${tdCls} w-40 text-gray-500`}>{row.label}</td>
                                        <td className={tdCls}>{row.value}</td>
                                    </tr>
                                ))}
                                {Object.entries(eq.userDefinedDataFields).map(([key, value]) => (
                                    <tr key={key}>
                                        <td className={`${tdCls} w-40 text-gray-500`}>{key}</td>
                                        <td className={tdCls}>{value}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className={`${card} flex-1 min-w-0 ${tableWrap}`}>
                        <table className={table}>
                            <thead className={thead}>
                                <tr>
                                    <th colSpan={2} className={thCls}>Lab Details</th>
                                </tr>
                            </thead>
                            <tbody className={tbodyDivide}>
                                {labDetails.map((row, idx) => (
                                    <tr key={`lab-${idx}`}>
                                        <td className={`${tdCls} w-40 text-gray-500`}>{row.label}</td>
                                        <td className={tdCls}>{row.value}</td>
                                    </tr>
                                ))}
                                {Object.entries(eq.lab?.userDefinedDataFields || {}).map(([key, value]) => (
                                    <tr key={key}>
                                        <td className={`${tdCls} w-40 text-gray-500`}>{key}</td>
                                        <td className={tdCls}>{value}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className={card}>
                    <ReportIncidentForm equipmentId={equipmentId} />
                </div>
            </div>
            <Toaster position='bottom-center' />
        </div>
    );
}

export default ReportIncidentPage;
