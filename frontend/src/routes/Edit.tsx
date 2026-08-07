import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import AppBanner from '../components/AppBanner';
import Sidebar from '../components/Sidebar';
import apiClient from '../api/client';
import {
    pageShell, pageBody, card, input, label as lbl, btnPrimary, btnSecondary, btnSecondarySm, btnDangerSm,
    h1, muted,
} from '../styles/ui';

interface EquipmentOption {
    id: string;
    name: string;
}

interface LabOption {
    id: string;
    name: string;
    equipment: EquipmentOption[];
}

interface ApiData {
    labs: LabOption[];
}

interface DataField { key: string; value: string }

type ItemType = 'lab' | 'equipment' | 'records';
type RecordType = 'task' | 'incident';

interface RecordOption { id: string; label: string }

interface EquipmentWithRecords {
    id: string;
    configs?: { id: string; name: string }[];
    incidentReports?: { id: string; title: string }[];
}

interface LabDetail {
    id: string;
    name: string;
    labOwner: string | null;
    labOwnerDiscordUserId: string | null;
    discordPeerMentorWebhookUrl: string | null;
    discordMaintenanceWebhookUrl: string | null;
    userDefinedDataFields: Record<string, unknown>;
}

interface EquipmentDetail {
    id: string;
    name: string;
    userDefinedDataFields: Record<string, unknown>;
}

const objectToFields = (obj: Record<string, unknown>): DataField[] =>
    Object.entries(obj || {}).map(([key, value]) => ({ key, value: String(value) }));

const fieldsToObject = (fields: DataField[]) =>
    Object.fromEntries(
        fields.map(f => [f.key.trim(), f.value.trim()]).filter(([key]) => key)
    );

function Edit() {
    const [labs, setLabs] = useState<LabOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingItem, setLoadingItem] = useState(false);
    const [itemType, setItemType] = useState<ItemType>('lab');
    const [selectedLabId, setSelectedLabId] = useState('');
    const [selectedEquipmentId, setSelectedEquipmentId] = useState('');
    const navigate = useNavigate();

    // "Records" tab — pick Lab + Equipment + which kind of record (Maintenance
    // Task or Incident Report; Logs are append-only and have no edit form),
    // then which existing one, then hand off to its existing edit page.
    const [recordLabId, setRecordLabId] = useState('');
    const [recordEquipmentId, setRecordEquipmentId] = useState('');
    const [recordType, setRecordType] = useState<RecordType>('task');
    const [equipmentConfigs, setEquipmentConfigs] = useState<{ id: string; name: string }[]>([]);
    const [equipmentIncidents, setEquipmentIncidents] = useState<{ id: string; title: string }[]>([]);
    const [selectedRecordId, setSelectedRecordId] = useState('');
    const [loadingRecords, setLoadingRecords] = useState(false);
    const recordEquipmentOptions = labs.find(l => l.id === recordLabId)?.equipment || [];
    const recordOptions: RecordOption[] = recordType === 'task'
        ? equipmentConfigs.map(c => ({ id: c.id, label: c.name }))
        : equipmentIncidents.map(i => ({ id: i.id, label: i.title }));

    const [labName, setLabName] = useState('');
    const [labOwner, setLabOwner] = useState('');
    const [labOwnerDiscordUserId, setLabOwnerDiscordUserId] = useState('');
    const [peerMentorWebhook, setPeerMentorWebhook] = useState('');
    const [maintenanceWebhook, setMaintenanceWebhook] = useState('');
    const [labDataFields, setLabDataFields] = useState<DataField[]>([]);

    const [equipmentName, setEquipmentName] = useState('');
    const [equipmentDataFields, setEquipmentDataFields] = useState<DataField[]>([]);

    const loadLabs = async () => {
        try {
            const res = await axios.get<ApiData>('http://localhost:3000/api');
            setLabs(res.data.labs || []);
        } catch (err) {
            console.error(err);
            toast.error('Failed to load labs');
        }
    };

    useEffect(() => {
        (async () => {
            setLoading(true);
            await loadLabs();
            setLoading(false);
        })();
        document.title = 'Edit';
    }, []);

    const equipmentOptions = labs.find(l => l.id === selectedLabId)?.equipment || [];

    const handleItemTypeChange = (type: ItemType) => {
        setItemType(type);
        setSelectedLabId('');
        setSelectedEquipmentId('');
    };

    const handleLabPick = async (labId: string) => {
        setSelectedLabId(labId);
        setSelectedEquipmentId('');
        if (itemType !== 'lab' || !labId) return;

        setLoadingItem(true);
        try {
            const res = await apiClient.get<LabDetail>(`/api/lab/${labId}`);
            setLabName(res.data.name);
            setLabOwner(res.data.labOwner || '');
            setLabOwnerDiscordUserId(res.data.labOwnerDiscordUserId || '');
            setPeerMentorWebhook(res.data.discordPeerMentorWebhookUrl || '');
            setMaintenanceWebhook(res.data.discordMaintenanceWebhookUrl || '');
            setLabDataFields(objectToFields(res.data.userDefinedDataFields));
        } catch (err) {
            console.error(err);
            toast.error('Failed to load lab details');
        } finally {
            setLoadingItem(false);
        }
    };

    const handleEquipmentPick = async (equipmentId: string) => {
        setSelectedEquipmentId(equipmentId);
        if (!equipmentId) return;

        setLoadingItem(true);
        try {
            const res = await apiClient.get<EquipmentDetail>(`/api/equipment/${equipmentId}`);
            setEquipmentName(res.data.name);
            setEquipmentDataFields(objectToFields(res.data.userDefinedDataFields));
        } catch (err) {
            console.error(err);
            toast.error('Failed to load equipment details');
        } finally {
            setLoadingItem(false);
        }
    };

    const handleRecordLabChange = (labId: string) => {
        setRecordLabId(labId);
        setRecordEquipmentId('');
        setEquipmentConfigs([]);
        setEquipmentIncidents([]);
        setSelectedRecordId('');
    };

    const handleRecordEquipmentChange = async (equipmentId: string) => {
        setRecordEquipmentId(equipmentId);
        setSelectedRecordId('');
        if (!equipmentId) return;

        setLoadingRecords(true);
        try {
            const res = await apiClient.get<EquipmentWithRecords>(`/api/equipment/${equipmentId}`);
            setEquipmentConfigs(res.data.configs || []);
            setEquipmentIncidents(res.data.incidentReports || []);
        } catch (err) {
            console.error(err);
            toast.error('Failed to load records for this equipment');
        } finally {
            setLoadingRecords(false);
        }
    };

    const handleRecordTypeChange = (type: RecordType) => {
        setRecordType(type);
        setSelectedRecordId('');
    };

    const handleRecordContinue = () => {
        if (!selectedRecordId) return;
        navigate(recordType === 'task' ? `/configInfo/${selectedRecordId}` : `/incidentInfo/${selectedRecordId}`);
    };

    const addLabDataField = () => setLabDataFields([...labDataFields, { key: '', value: '' }]);
    const removeLabDataField = (i: number) => setLabDataFields(labDataFields.filter((_, idx) => idx !== i));
    const updateLabDataField = (i: number, field: 'key' | 'value', value: string) =>
        setLabDataFields(labDataFields.map((df, idx) => idx === i ? { ...df, [field]: value } : df));

    const addEquipmentDataField = () => setEquipmentDataFields([...equipmentDataFields, { key: '', value: '' }]);
    const removeEquipmentDataField = (i: number) => setEquipmentDataFields(equipmentDataFields.filter((_, idx) => idx !== i));
    const updateEquipmentDataField = (i: number, field: 'key' | 'value', value: string) =>
        setEquipmentDataFields(equipmentDataFields.map((df, idx) => idx === i ? { ...df, [field]: value } : df));

    const handleSaveLab = () => {
        if (!labName.trim()) {
            toast.error('Lab Name is required');
            return;
        }
        toast.promise(
            apiClient.patch(`/api/lab/${selectedLabId}`, {
                name: labName.trim(),
                labOwner: labOwner.trim() || null,
                labOwnerDiscordUserId: labOwnerDiscordUserId.trim() || null,
                discordPeerMentorWebhookUrl: peerMentorWebhook.trim() || null,
                discordMaintenanceWebhookUrl: maintenanceWebhook.trim() || null,
                userDefinedDataFields: fieldsToObject(labDataFields),
            }),
            {
                loading: 'Saving...',
                success: 'Lab updated',
                error: (err) => err?.response?.data?.error ?? 'Failed to update lab',
            }
        ).then(() => loadLabs()).catch(() => { });
    };

    const handleSaveEquipment = () => {
        if (!equipmentName.trim()) {
            toast.error('Equipment Name is required');
            return;
        }
        toast.promise(
            apiClient.patch(`/api/equipment/${selectedEquipmentId}`, {
                name: equipmentName.trim(),
                userDefinedDataFields: fieldsToObject(equipmentDataFields),
            }),
            {
                loading: 'Saving...',
                success: 'Equipment updated',
                error: (err) => err?.response?.data?.error ?? 'Failed to update equipment',
            }
        ).then(() => loadLabs()).catch(() => { });
    };

    if (loading) return <div className="flex-1 flex items-center justify-center text-gray-500">Loading...</div>;

    return (
        <div className={pageShell}>
            <AppBanner></AppBanner>

            <div className={pageBody}>
                <Sidebar labs={labs} />

                <div className="flex-1 flex flex-col gap-4 min-w-0">
                    <div>
                        <h2 className={h1}>Edit Existing Items</h2>
                        <p className={`${muted} mt-1`}>
                            Update a lab's or equipment's own details. Nested equipment, maintenance configurations,
                            and logs are edited from their own pages.
                        </p>
                    </div>

                    <div className="flex gap-2 flex-wrap">
                        <button type="button" className={itemType === 'lab' ? btnPrimary : btnSecondary} onClick={() => handleItemTypeChange('lab')}>
                            Lab
                        </button>
                        <button type="button" className={itemType === 'equipment' ? btnPrimary : btnSecondary} onClick={() => handleItemTypeChange('equipment')}>
                            Equipment
                        </button>
                        <button type="button" className={itemType === 'records' ? btnPrimary : btnSecondary} onClick={() => handleItemTypeChange('records')}>
                            Records
                        </button>
                    </div>

                    {itemType === 'lab' && (
                        <div className="max-w-2xl">
                            <label htmlFor="editLabSelect" className={lbl}>Select a Lab</label>
                            <select id="editLabSelect" value={selectedLabId} onChange={e => handleLabPick(e.target.value)} className={input}>
                                <option value="" disabled>Choose a lab</option>
                                {labs.map(lab => (
                                    <option key={lab.id} value={lab.id}>{lab.name}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {itemType === 'equipment' && (
                        <div className="max-w-2xl flex flex-col gap-3">
                            <div>
                                <label htmlFor="editEqLabSelect" className={lbl}>Lab</label>
                                <select id="editEqLabSelect" value={selectedLabId} onChange={e => handleLabPick(e.target.value)} className={input}>
                                    <option value="" disabled>Choose a lab</option>
                                    {labs.map(lab => (
                                        <option key={lab.id} value={lab.id}>{lab.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label htmlFor="editEqSelect" className={lbl}>Equipment</label>
                                <select id="editEqSelect" value={selectedEquipmentId} onChange={e => handleEquipmentPick(e.target.value)} disabled={!selectedLabId} className={input}>
                                    <option value="" disabled>{selectedLabId ? 'Choose equipment' : 'Choose a lab first'}</option>
                                    {equipmentOptions.map(eq => (
                                        <option key={eq.id} value={eq.id}>{eq.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    {loadingItem && <div className={muted}>Loading details...</div>}

                    {itemType === 'lab' && selectedLabId && !loadingItem && (
                        <form className={`${card} max-w-2xl flex flex-col gap-6`} onSubmit={(e) => e.preventDefault()}>
                            <div className="flex flex-col gap-3">
                                <div>
                                    <label htmlFor="editLabName" className={lbl}>Lab Name <span className="text-red-600">*</span></label>
                                    <input type="text" id="editLabName" value={labName} onChange={e => setLabName(e.target.value)} className={input} />
                                </div>
                                <div>
                                    <label htmlFor="editLabOwner" className={lbl}>Lab Owner</label>
                                    <input type="text" id="editLabOwner" value={labOwner} onChange={e => setLabOwner(e.target.value)} className={input} />
                                </div>
                                <div>
                                    <label htmlFor="editLabOwnerDiscordUserId" className={lbl}>Lab Owner Discord User ID</label>
                                    <input type="text" id="editLabOwnerDiscordUserId" placeholder="e.g. 123456789012345678" value={labOwnerDiscordUserId} onChange={e => setLabOwnerDiscordUserId(e.target.value)} className={input} />
                                </div>
                                <div>
                                    <label htmlFor="editPeerMentorWebhook" className={lbl}>Discord Webhook: Peer Mentors + Admins</label>
                                    <input type="text" id="editPeerMentorWebhook" value={peerMentorWebhook} onChange={e => setPeerMentorWebhook(e.target.value)} className={input} />
                                </div>
                                <div>
                                    <label htmlFor="editMaintenanceWebhook" className={lbl}>Discord Webhook: Maintenance Team + Lab Owner</label>
                                    <input type="text" id="editMaintenanceWebhook" value={maintenanceWebhook} onChange={e => setMaintenanceWebhook(e.target.value)} className={input} />
                                </div>
                            </div>

                            <div className="flex flex-col gap-3">
                                <span className="text-sm font-semibold text-gray-700">Data Field(s)</span>
                                {labDataFields.map((df, i) => (
                                    <div key={i} className="flex gap-2 items-center">
                                        <input type="text" placeholder="key" value={df.key} className={input}
                                            onChange={e => updateLabDataField(i, 'key', e.target.value)} />
                                        <input type="text" placeholder="value" value={df.value} className={input}
                                            onChange={e => updateLabDataField(i, 'value', e.target.value)} />
                                        <button type="button" className={btnDangerSm} onClick={() => removeLabDataField(i)}>Remove</button>
                                    </div>
                                ))}
                                <button type="button" className={`${btnSecondarySm} self-start`} onClick={addLabDataField}>
                                    + Add Data Field
                                </button>
                            </div>

                            <button type="button" className={`${btnPrimary} self-start`} onClick={handleSaveLab}>Save Changes</button>
                        </form>
                    )}

                    {itemType === 'equipment' && selectedEquipmentId && !loadingItem && (
                        <form className={`${card} max-w-2xl flex flex-col gap-6`} onSubmit={(e) => e.preventDefault()}>
                            <div>
                                <label htmlFor="editEquipmentName" className={lbl}>Equipment Name <span className="text-red-600">*</span></label>
                                <input type="text" id="editEquipmentName" value={equipmentName} onChange={e => setEquipmentName(e.target.value)} className={input} />
                            </div>

                            <div className="flex flex-col gap-3">
                                <span className="text-sm font-semibold text-gray-700">Data Field(s)</span>
                                {equipmentDataFields.map((df, i) => (
                                    <div key={i} className="flex gap-2 items-center">
                                        <input type="text" placeholder="key" value={df.key} className={input}
                                            onChange={e => updateEquipmentDataField(i, 'key', e.target.value)} />
                                        <input type="text" placeholder="value" value={df.value} className={input}
                                            onChange={e => updateEquipmentDataField(i, 'value', e.target.value)} />
                                        <button type="button" className={btnDangerSm} onClick={() => removeEquipmentDataField(i)}>Remove</button>
                                    </div>
                                ))}
                                <button type="button" className={`${btnSecondarySm} self-start`} onClick={addEquipmentDataField}>
                                    + Add Data Field
                                </button>
                            </div>

                            <button type="button" className={`${btnPrimary} self-start`} onClick={handleSaveEquipment}>Save Changes</button>
                        </form>
                    )}

                    {itemType === 'records' && (
                        <form className={`${card} max-w-2xl flex flex-col gap-6`} onSubmit={(e) => e.preventDefault()}>
                            <div className="flex flex-col gap-3">
                                <span className="text-sm font-semibold text-gray-700">What kind of record?</span>
                                <p className={`${muted} -mt-2`}>
                                    Maintenance Logs are append-only and don't have an edit form — add a new log instead if something needs correcting.
                                </p>
                                <div className="flex gap-2 flex-wrap">
                                    <button type="button" className={recordType === 'task' ? btnPrimary : btnSecondary} onClick={() => handleRecordTypeChange('task')}>
                                        Maintenance Task
                                    </button>
                                    <button type="button" className={recordType === 'incident' ? btnPrimary : btnSecondary} onClick={() => handleRecordTypeChange('incident')}>
                                        Incident Report
                                    </button>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3">
                                <div>
                                    <label htmlFor="recordLab" className={lbl}>Lab</label>
                                    <select id="recordLab" value={recordLabId} onChange={e => handleRecordLabChange(e.target.value)} className={input}>
                                        <option value="" disabled>Choose a lab</option>
                                        {labs.map(lab => (
                                            <option key={lab.id} value={lab.id}>{lab.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="recordEquipment" className={lbl}>Equipment</label>
                                    <select id="recordEquipment" value={recordEquipmentId} onChange={e => handleRecordEquipmentChange(e.target.value)} disabled={!recordLabId} className={input}>
                                        <option value="" disabled>{recordLabId ? 'Choose equipment' : 'Choose a lab first'}</option>
                                        {recordEquipmentOptions.map(eq => (
                                            <option key={eq.id} value={eq.id}>{eq.name}</option>
                                        ))}
                                    </select>
                                </div>

                                {recordEquipmentId && !loadingRecords && (
                                    <div>
                                        <label htmlFor="recordSelect" className={lbl}>{recordType === 'task' ? 'Maintenance Task' : 'Incident Report'}</label>
                                        <select id="recordSelect" value={selectedRecordId} onChange={e => setSelectedRecordId(e.target.value)} className={input}>
                                            <option value="" disabled>
                                                {recordOptions.length === 0 ? 'None exist for this equipment yet' : 'Choose one'}
                                            </option>
                                            {recordOptions.map(opt => (
                                                <option key={opt.id} value={opt.id}>{opt.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </div>

                            {loadingRecords && <div className={muted}>Loading records...</div>}

                            <button type="button" className={`${btnPrimary} self-start`} onClick={handleRecordContinue} disabled={!selectedRecordId}>
                                Continue
                            </button>
                        </form>
                    )}

                    <Toaster position='bottom-center' />
                </div>
            </div>
        </div>
    );
}

export default Edit;
