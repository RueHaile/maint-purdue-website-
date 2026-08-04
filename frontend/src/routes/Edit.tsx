import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { Link } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import AppBanner from '../components/AppBanner';
import apiClient from '../api/client';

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

type ItemType = 'lab' | 'equipment';

interface LabDetail {
    id: string;
    name: string;
    labOwner: string | null;
    labOwnerDiscordWebhookUrl: string | null;
    discordGroupWebhookUrl: string | null;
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

    const [labName, setLabName] = useState('');
    const [labOwner, setLabOwner] = useState('');
    const [labOwnerWebhook, setLabOwnerWebhook] = useState('');
    const [groupWebhook, setGroupWebhook] = useState('');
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
            setLabOwnerWebhook(res.data.labOwnerDiscordWebhookUrl || '');
            setGroupWebhook(res.data.discordGroupWebhookUrl || '');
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
                labOwnerDiscordWebhookUrl: labOwnerWebhook.trim() || null,
                discordGroupWebhookUrl: groupWebhook.trim() || null,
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

    if (loading) return <div className="loading">Loading...</div>;

    return (
        <div className="dashboard-container">
            <AppBanner></AppBanner>

            <div className="dashboard-body">
                <div className="sidebar-left">
                    <table>
                        <thead>
                            <tr>
                                <th><Link to="/add">Add</Link></th>
                            </tr>
                        </thead>
                    </table>
                </div>

                <div className="add">
                    <div className="add-header">
                        <h2>Edit Existing Items</h2>
                        <p className="add-subtitle">
                            Update a lab's or equipment's own details. Nested equipment, maintenance configurations,
                            and logs are edited from their own pages.
                        </p>
                    </div>

                    <div className="item-type-toggle view-toggle">
                        <button type="button" className={itemType === 'lab' ? 'active' : ''} onClick={() => handleItemTypeChange('lab')}>
                            Lab
                        </button>
                        <button type="button" className={itemType === 'equipment' ? 'active' : ''} onClick={() => handleItemTypeChange('equipment')}>
                            Equipment
                        </button>
                    </div>

                    {itemType === 'lab' && (
                        <div className="add-form-section">
                            <div className="form-field">
                                <label htmlFor="editLabSelect">Select a Lab</label>
                                <select id="editLabSelect" value={selectedLabId} onChange={e => handleLabPick(e.target.value)}>
                                    <option value="" disabled>Choose a lab</option>
                                    {labs.map(lab => (
                                        <option key={lab.id} value={lab.id}>{lab.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    {itemType === 'equipment' && (
                        <div className="add-form-section">
                            <div className="form-field">
                                <label htmlFor="editEqLabSelect">Lab</label>
                                <select id="editEqLabSelect" value={selectedLabId} onChange={e => handleLabPick(e.target.value)}>
                                    <option value="" disabled>Choose a lab</option>
                                    {labs.map(lab => (
                                        <option key={lab.id} value={lab.id}>{lab.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-field">
                                <label htmlFor="editEqSelect">Equipment</label>
                                <select id="editEqSelect" value={selectedEquipmentId} onChange={e => handleEquipmentPick(e.target.value)} disabled={!selectedLabId}>
                                    <option value="" disabled>{selectedLabId ? 'Choose equipment' : 'Choose a lab first'}</option>
                                    {equipmentOptions.map(eq => (
                                        <option key={eq.id} value={eq.id}>{eq.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    {loadingItem && <div className="loading">Loading details...</div>}

                    {itemType === 'lab' && selectedLabId && !loadingItem && (
                        <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
                            <div className="add-form-section">
                                <div className="form-field">
                                    <label htmlFor="editLabName">Lab Name <span className="required-asterisk">*</span></label>
                                    <input type="text" id="editLabName" value={labName} onChange={e => setLabName(e.target.value)} />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="editLabOwner">Lab Owner</label>
                                    <input type="text" id="editLabOwner" value={labOwner} onChange={e => setLabOwner(e.target.value)} />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="editLabOwnerWebhook">Lab Owner Discord Webhook</label>
                                    <input type="text" id="editLabOwnerWebhook" value={labOwnerWebhook} onChange={e => setLabOwnerWebhook(e.target.value)} />
                                </div>
                                <div className="form-field">
                                    <label htmlFor="editGroupWebhook">Discord Group Webhook</label>
                                    <input type="text" id="editGroupWebhook" value={groupWebhook} onChange={e => setGroupWebhook(e.target.value)} />
                                </div>
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">Data Field(s)</span>
                                {labDataFields.map((df, i) => (
                                    <div key={i} className="data-field-row">
                                        <input type="text" placeholder="key" value={df.key}
                                            onChange={e => updateLabDataField(i, 'key', e.target.value)} />
                                        <input type="text" placeholder="value" value={df.value}
                                            onChange={e => updateLabDataField(i, 'value', e.target.value)} />
                                        <button type="button" className="add-remove-button" onClick={() => removeLabDataField(i)}>Remove</button>
                                    </div>
                                ))}
                                <button type="button" className="add-secondary-button" onClick={addLabDataField}>
                                    + Add Data Field
                                </button>
                            </div>

                            <button type="button" className="add-submit-button" onClick={handleSaveLab}>Save Changes</button>
                        </form>
                    )}

                    {itemType === 'equipment' && selectedEquipmentId && !loadingItem && (
                        <form className="add-form-card" onSubmit={(e) => e.preventDefault()}>
                            <div className="add-form-section">
                                <div className="form-field">
                                    <label htmlFor="editEquipmentName">Equipment Name <span className="required-asterisk">*</span></label>
                                    <input type="text" id="editEquipmentName" value={equipmentName} onChange={e => setEquipmentName(e.target.value)} />
                                </div>
                            </div>

                            <div className="add-form-section">
                                <span className="add-form-section-title">Data Field(s)</span>
                                {equipmentDataFields.map((df, i) => (
                                    <div key={i} className="data-field-row">
                                        <input type="text" placeholder="key" value={df.key}
                                            onChange={e => updateEquipmentDataField(i, 'key', e.target.value)} />
                                        <input type="text" placeholder="value" value={df.value}
                                            onChange={e => updateEquipmentDataField(i, 'value', e.target.value)} />
                                        <button type="button" className="add-remove-button" onClick={() => removeEquipmentDataField(i)}>Remove</button>
                                    </div>
                                ))}
                                <button type="button" className="add-secondary-button" onClick={addEquipmentDataField}>
                                    + Add Data Field
                                </button>
                            </div>

                            <button type="button" className="add-submit-button" onClick={handleSaveEquipment}>Save Changes</button>
                        </form>
                    )}

                    <Toaster position='bottom-center' />
                </div>
            </div>
        </div>
    );
}

export default Edit;
