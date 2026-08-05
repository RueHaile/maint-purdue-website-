import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { calendarDateKey } from '../utils/date';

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
    MAINTENANCE_COMPLETED: 'green',
    MAINTENANCE_DUE: 'yellow',
    MAINTENANCE_OVERDUE: 'red',
    ISSUE_REPORTED: 'blue',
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
        <div className="maintenance-calendar">
            <div className="calendar-header">
                <button
                    type="button"
                    onClick={() => setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
                >
                    ← Prev
                </button>
                <h3>{monthLabel}{loading ? ' (loading...)' : ''}</h3>
                <button
                    type="button"
                    onClick={() => setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                >
                    Next →
                </button>
            </div>

            <div className="calendar-grid">
                {WEEKDAYS.map((d) => (
                    <div key={d} className="calendar-weekday">{d}</div>
                ))}
                {weeks.flat().map((day) => {
                    const key = toDateKey(day);
                    const dayEvents = eventsByDay.get(key) ?? [];
                    const outsideMonth = day.getMonth() !== currentMonth.getMonth();
                    return (
                        <div
                            key={key}
                            className={`calendar-cell ${outsideMonth ? 'outside-month' : ''} ${key === today ? 'today' : ''}`}
                        >
                            <div className="calendar-day-number">{day.getDate()}</div>
                            {dayEvents.map((event, idx) => (
                                <div
                                    key={idx}
                                    className="calendar-event"
                                    title={`${event.taskName} (${event.equipmentName})`}
                                    onClick={() => navigate(`/equipment/${event.equipmentId}`)}
                                >
                                    <span className={`color-dot ${EVENT_COLOR[event.type]}`} />
                                    {event.taskName}
                                </div>
                            ))}
                        </div>
                    );
                })}
            </div>

            <div className="calendar-legend">
                {(Object.keys(EVENT_LABEL) as CalendarEventType[]).map((type) => (
                    <span key={type} className="calendar-legend-item">
                        <span className={`color-dot ${EVENT_COLOR[type]}`} />
                        {EVENT_LABEL[type]}
                    </span>
                ))}
            </div>
        </div>
    );
}

export default MaintenanceCalendar;
