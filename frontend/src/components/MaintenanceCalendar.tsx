import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { calendarDateKey } from '../utils/date';
import { card, btnSecondarySm, h3, muted } from '../styles/ui';

type CalendarEventType =
    | 'MAINTENANCE_COMPLETED'
    | 'MAINTENANCE_DUE'
    | 'MAINTENANCE_OVERDUE'
    | 'ISSUE_REPORTED';

interface CalendarEvent {
    type: CalendarEventType;
    date: string;
    equipmentId: string;
    equipmentName: string;
    taskName: string;
}

const EVENT_COLOR: Record<CalendarEventType, string> = {
    MAINTENANCE_COMPLETED: 'bg-green-600',
    MAINTENANCE_DUE: 'bg-amber-500',
    MAINTENANCE_OVERDUE: 'bg-red-600',
    ISSUE_REPORTED: 'bg-blue-600',
};

const EVENT_LABEL: Record<CalendarEventType, string> = {
    MAINTENANCE_COMPLETED: 'Maintenance completed',
    MAINTENANCE_DUE: 'Maintenance due',
    MAINTENANCE_OVERDUE: 'Maintenance overdue',
    ISSUE_REPORTED: 'Issue reported',
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDateKey(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getMonthGrid(year: number, month: number): Date[][] {
    const firstOfMonth = new Date(year, month, 1);
    const gridStart = new Date(year, month, 1 - firstOfMonth.getDay());
    const weeks: Date[][] = [];
    const cursor = new Date(gridStart);
    for (let w = 0; w < 6; w++) {
        weeks.push(
            Array.from({ length: 7 }, () => {
                const d = new Date(cursor);
                cursor.setDate(cursor.getDate() + 1);
                return d;
            })
        );
    }
    return weeks;
}

interface MaintenanceCalendarProps {
    labId?: string;
}

function MaintenanceCalendar({ labId }: MaintenanceCalendarProps) {
    const navigate = useNavigate();
    const [currentMonth, setCurrentMonth] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [loading, setLoading] = useState(true);

    const weeks = useMemo(
        () => getMonthGrid(currentMonth.getFullYear(), currentMonth.getMonth()),
        [currentMonth]
    );

    const fetchEvents = useCallback(() => {
        const start = weeks[0][0];
        const end = weeks[weeks.length - 1][6];
        setLoading(true);
        apiClient
            .get<{ events: CalendarEvent[] }>('/api/dashboard/calendar', {
                params: { start: start.toISOString(), end: end.toISOString(), labId },
            })
            .then((res) => setEvents(res.data.events))
            .catch((err) => console.error(err))
            .finally(() => setLoading(false));
    }, [weeks, labId]);

    useEffect(() => {
        fetchEvents();
    }, [fetchEvents]);

    const eventsByDay = useMemo(() => {
        const map = new Map<string, CalendarEvent[]>();
        for (const event of events) {
            const key = calendarDateKey(event.date);
            if (!map.has(key)) map.set(key, []);
            map.get(key)!.push(event);
        }
        return map;
    }, [events]);

    const today = toDateKey(new Date());
    const monthLabel = currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    return (
        <div className={`${card} flex flex-col gap-4`}>
            <div className="flex items-center justify-between gap-3">
                <button
                    type="button"
                    className={btnSecondarySm}
                    onClick={() => setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
                >
                    ← Prev
                </button>
                <h3 className={h3}>{monthLabel}{loading ? ' (loading...)' : ''}</h3>
                <button
                    type="button"
                    className={btnSecondarySm}
                    onClick={() => setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                >
                    Next →
                </button>
            </div>

            <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((d) => (
                    <div key={d} className="text-center text-xs text-gray-500 py-1">{d}</div>
                ))}
                {weeks.flat().map((day) => {
                    const key = toDateKey(day);
                    const dayEvents = eventsByDay.get(key) ?? [];
                    const outsideMonth = day.getMonth() !== currentMonth.getMonth();
                    return (
                        <div
                            key={key}
                            className={`min-h-20 rounded-md p-1.5 text-xs border ${outsideMonth ? 'opacity-40 border-gray-100' : 'border-gray-200'} ${key === today ? 'ring-2 ring-indigo-500' : ''}`}
                        >
                            <div className="font-semibold text-gray-700 mb-1">{day.getDate()}</div>
                            {dayEvents.map((event, idx) => (
                                <div
                                    key={idx}
                                    className="flex items-center gap-1 mb-0.5 cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap text-gray-700 hover:text-indigo-600"
                                    title={`${event.taskName} (${event.equipmentName})`}
                                    onClick={() => navigate(`/equipment/${event.equipmentId}`)}
                                >
                                    <span className={`inline-block w-2 h-2 rounded-full flex-shrink-0 ${EVENT_COLOR[event.type]}`} />
                                    {event.taskName}
                                </div>
                            ))}
                        </div>
                    );
                })}
            </div>

            <div className="flex gap-4 flex-wrap">
                {(Object.keys(EVENT_LABEL) as CalendarEventType[]).map((type) => (
                    <span key={type} className={`flex items-center gap-1.5 ${muted}`}>
                        <span className={`inline-block w-2 h-2 rounded-full ${EVENT_COLOR[type]}`} />
                        {EVENT_LABEL[type]}
                    </span>
                ))}
            </div>
        </div>
    );
}

export default MaintenanceCalendar;
