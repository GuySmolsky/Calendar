document.addEventListener('DOMContentLoaded', function () {
    // DOM Elements
    const calendarGrid = document.getElementById('calendar-grid');
    const monthYearDisplay = document.getElementById('month-year');
    const prevMonthBtn = document.getElementById('prev-month-btn');
    const nextMonthBtn = document.getElementById('next-month-btn');
    const prevYearBtn = document.getElementById('prev-year-btn');
    const nextYearBtn = document.getElementById('next-year-btn');
    const todayBtn = document.getElementById('today-btn');
    const addEventBtn = document.getElementById('add-event-btn');
    const eventModal = document.getElementById('event-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const eventForm = document.getElementById('event-form');
    const deleteEventBtn = document.getElementById('delete-event-btn');
    const eventsSidebar = document.getElementById('events-sidebar');
    const selectedDateDisplay = document.getElementById('selected-date');
    const eventsList = document.getElementById('events-list');
    const closeSidebarBtn = document.getElementById('close-sidebar');

    // State variables
    let currentDate = new Date();
    let currentMonth = currentDate.getMonth();
    let currentYear = currentDate.getFullYear();
    let selectedDate = null;
    let events = loadEvents();
    let editingEventId = null;

    // Initialize the calendar
    renderCalendar();

    // Event listeners for navigation
    prevMonthBtn.addEventListener('click', goToPrevMonth);
    nextMonthBtn.addEventListener('click', goToNextMonth);
    prevYearBtn.addEventListener('click', goToPrevYear);
    nextYearBtn.addEventListener('click', goToNextYear);
    todayBtn.addEventListener('click', goToToday);

    // Event listeners for modal
    addEventBtn.addEventListener('click', openNewEventModal);
    closeModalBtn.addEventListener('click', closeModal);
    eventForm.addEventListener('submit', handleEventFormSubmit);
    deleteEventBtn.addEventListener('click', handleEventDelete);

    // Event listeners for sidebar
    closeSidebarBtn.addEventListener('click', closeSidebar);

    // Event listener for all-day checkbox
    document.getElementById('event-all-day').addEventListener('change', function () {
        const startTimeInput = document.getElementById('event-start-time');
        const endTimeInput = document.getElementById('event-end-time');

        if (this.checked) {
            startTimeInput.disabled = true;
            endTimeInput.disabled = true;
        } else {
            startTimeInput.disabled = false;
            endTimeInput.disabled = false;
        }
    });

    // Event listener for window click to close modal
    window.addEventListener('click', function (event) {
        if (event.target === eventModal) {
            closeModal();
        }
    });

    // Functions
    function renderCalendar() {
        // Clear grid
        calendarGrid.innerHTML = '';

        // Set month and year display
        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        monthYearDisplay.textContent = `${monthNames[currentMonth]} ${currentYear}`;

        // Get first day of the month
        const firstDay = new Date(currentYear, currentMonth, 1);

        // Get last day of the month
        const lastDay = new Date(currentYear, currentMonth + 1, 0);

        // Get day of the week of the first day (0-6, Sunday-Saturday)
        let firstDayOfWeek = firstDay.getDay();

        // Get total days in the month
        const totalDays = lastDay.getDate();

        // Get last day of previous month
        const prevMonthLastDay = new Date(currentYear, currentMonth, 0).getDate();

        // Calculate days from previous month to display
        let daysPrevMonth = firstDayOfWeek;

        // Calculate total cells needed (42 = 6 rows * 7 days)
        const totalCells = 42;

        // Calculate days from next month to display
        let daysNextMonth = totalCells - (daysPrevMonth + totalDays);

        // Create calendar cells
        // Previous month days
        for (let i = daysPrevMonth - 1; i >= 0; i--) {
            const day = prevMonthLastDay - i;
            const date = new Date(currentYear, currentMonth - 1, day);
            createCalendarDay(date, true);
        }

        // Current month days
        for (let i = 1; i <= totalDays; i++) {
            const date = new Date(currentYear, currentMonth, i);
            createCalendarDay(date, false);
        }

        // Next month days
        for (let i = 1; i <= daysNextMonth; i++) {
            const date = new Date(currentYear, currentMonth + 1, i);
            createCalendarDay(date, true);
        }
    }

    function createCalendarDay(date, isOtherMonth) {
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day';
        dayElement.dataset.date = formatDate(date);

        if (isOtherMonth) {
            dayElement.classList.add('other-month');
        }

        // Add 'today' class if it's today
        const today = new Date();
        if (date.getDate() === today.getDate() &&
            date.getMonth() === today.getMonth() &&
            date.getFullYear() === today.getFullYear()) {
            dayElement.classList.add('today');
        }

        // Add 'selected' class if it's the selected date
        if (selectedDate &&
            date.getDate() === selectedDate.getDate() &&
            date.getMonth() === selectedDate.getMonth() &&
            date.getFullYear() === selectedDate.getFullYear()) {
            dayElement.classList.add('selected');
        }

        // Create date label
        const dateLabel = document.createElement('div');
        dateLabel.className = 'date-label';
        dateLabel.textContent = date.getDate();
        dayElement.appendChild(dateLabel);

        // Add events container
        const eventsContainer = document.createElement('div');
        eventsContainer.className = 'events-container';
        dayElement.appendChild(eventsContainer);

        // Find events for this day
        const dateString = formatDate(date);
        const eventsForDay = events.filter(event => event.date === dateString);

        // Limit to 3 events visible, show '+n more' for the rest
        const visibleEvents = eventsForDay.slice(0, 3);

        // Add visible events
        visibleEvents.forEach(event => {
            const eventElement = document.createElement('div');
            eventElement.className = 'event';
            eventElement.style.backgroundColor = lightenColor(event.color, 0.9);
            eventElement.style.borderLeftColor = event.color;
            eventElement.textContent = event.title;
            eventElement.dataset.eventId = event.id;

            // Event click handler
            eventElement.addEventListener('click', function (e) {
                e.stopPropagation(); // Don't trigger day click
                openEventDetails(event.id);
            });

            eventsContainer.appendChild(eventElement);
        });

        // Add 'more events' indicator if needed
        if (eventsForDay.length > 3) {
            const moreEvents = document.createElement('div');
            moreEvents.className = 'more-events';
            moreEvents.textContent = `+${eventsForDay.length - 3} more`;

            moreEvents.addEventListener('click', function (e) {
                e.stopPropagation(); // Don't trigger day click
                showEventsForDate(date);
            });

            eventsContainer.appendChild(moreEvents);
        }

        // Add click handler for selecting a day
        dayElement.addEventListener('click', function () {
            // Remove 'selected' class from previously selected day
            const previousSelected = document.querySelector('.calendar-day.selected');
            if (previousSelected) {
                previousSelected.classList.remove('selected');
            }

            // Add 'selected' class to clicked day
            dayElement.classList.add('selected');

            // Update selected date
            selectedDate = new Date(date);

            // Show events for this date
            showEventsForDate(date);
        });

        calendarGrid.appendChild(dayElement);
    }

    function showEventsForDate(date) {
        // Update sidebar header
        const options = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
        selectedDateDisplay.textContent = date.toLocaleDateString(undefined, options);

        // Get events for this date
        const dateString = formatDate(date);
        const eventsForDay = events.filter(event => event.date === dateString);

        // Update events list
        eventsList.innerHTML = '';

        if (eventsForDay.length === 0) {
            const emptyMessage = document.createElement('div');
            emptyMessage.className = 'empty-events';
            emptyMessage.textContent = 'No events for the selected date';
            eventsList.appendChild(emptyMessage);
        } else {
            eventsForDay.forEach(event => {
                const eventItem = document.createElement('div');
                eventItem.className = 'event-item';
                eventItem.style.borderLeftColor = event.color;

                let timeText = 'All day';
                if (!event.allDay && event.startTime) {
                    timeText = event.startTime;
                    if (event.endTime) {
                        timeText += ` - ${event.endTime}`;
                    }
                }

                const timeElement = document.createElement('div');
                timeElement.className = 'event-time';
                timeElement.textContent = timeText;

                const titleElement = document.createElement('div');
                titleElement.className = 'event-title';
                titleElement.textContent = event.title;

                eventItem.appendChild(timeElement);
                eventItem.appendChild(titleElement);

                if (event.location) {
                    const locationElement = document.createElement('div');
                    locationElement.className = 'event-location';
                    locationElement.innerHTML = `<i class="fas fa-map-marker-alt"></i> ${event.location}`;
                    eventItem.appendChild(locationElement);
                }

                // Click handler to edit the event
                eventItem.addEventListener('click', function () {
                    openEventDetails(event.id);
                });

                eventsList.appendChild(eventItem);
            });
        }

        // Open sidebar
        eventsSidebar.classList.add('open');
    }

    function openEventDetails(eventId) {
        // Find the event
        const event = events.find(e => e.id === eventId);
        if (!event) return;

        // Set form fields
        document.getElementById('event-title').value = event.title;
        document.getElementById('event-date').value = event.date;
        document.getElementById('event-start-time').value = event.startTime || '';
        document.getElementById('event-end-time').value = event.endTime || '';
        document.getElementById('event-color').value = event.color;
        document.getElementById('event-description').value = event.description || '';
        document.getElementById('event-location').value = event.location || '';
        document.getElementById('event-all-day').checked = event.allDay;

        // Disable time inputs if all day
        if (event.allDay) {
            document.getElementById('event-start-time').disabled = true;
            document.getElementById('event-end-time').disabled = true;
        } else {
            document.getElementById('event-start-time').disabled = false;
            document.getElementById('event-end-time').disabled = false;
        }

        // Set editing mode
        editingEventId = eventId;
        document.getElementById('modal-title').textContent = 'Edit Event';
        document.getElementById('delete-event-btn').style.display = 'block';

        // Open modal
        openModal();
    }

    function openNewEventModal() {
        // Reset form
        eventForm.reset();

        // If a date is selected, set it in the form
        if (selectedDate) {
            document.getElementById('event-date').value = formatDate(selectedDate);
        } else {
            document.getElementById('event-date').value = formatDate(new Date());
        }

        // Set default color
        document.getElementById('event-color').value = '#4285F4';

        // Enable time inputs
        document.getElementById('event-start-time').disabled = false;
        document.getElementById('event-end-time').disabled = false;

        // Set adding mode
        editingEventId = null;
        document.getElementById('modal-title').textContent = 'Add New Event';
        document.getElementById('delete-event-btn').style.display = 'none';

        // Open modal
        openModal();
    }

    function openModal() {
        eventModal.classList.add('show');
    }

    function closeModal() {
        eventModal.classList.remove('show');
        // Reset editing state
        editingEventId = null;
    }

    function closeSidebar() {
        eventsSidebar.classList.remove('open');
    }

    function handleEventFormSubmit(e) {
        e.preventDefault();

        // Get form values
        const title = document.getElementById('event-title').value;
        const date = document.getElementById('event-date').value;
        const startTime = document.getElementById('event-start-time').value;
        const endTime = document.getElementById('event-end-time').value;
        const color = document.getElementById('event-color').value;
        const description = document.getElementById('event-description').value;
        const location = document.getElementById('event-location').value;
        const allDay = document.getElementById('event-all-day').checked;

        if (editingEventId) {
            // Update existing event
            const eventIndex = events.findIndex(e => e.id === editingEventId);
            if (eventIndex !== -1) {
                events[eventIndex] = {
                    ...events[eventIndex],
                    title,
                    date,
                    startTime: allDay ? null : startTime,
                    endTime: allDay ? null : endTime,
                    color,
                    description,
                    location,
                    allDay
                };
            }
        } else {
            // Create new event
            const newEvent = {
                id: generateEventId(),
                title,
                date,
                startTime: allDay ? null : startTime,
                endTime: allDay ? null : endTime,
                color,
                description,
                location,
                allDay
            };

            events.push(newEvent);
        }

        // Save events to localStorage
        saveEvents();

        // Close modal
        closeModal();

        // Re-render calendar
        renderCalendar();

        // Show events for the date if sidebar is open
        if (eventsSidebar.classList.contains('open') && selectedDate) {
            showEventsForDate(selectedDate);
        }
    }

    function handleEventDelete() {
        if (!editingEventId) return;

        // Show confirmation dialog
        if (confirm('Are you sure you want to delete this event?')) {
            // Remove event from array
            events = events.filter(e => e.id !== editingEventId);

            // Save updated events
            saveEvents();

            // Close modal
            closeModal();

            // Re-render calendar
            renderCalendar();

            // Update sidebar if open
            if (eventsSidebar.classList.contains('open') && selectedDate) {
                showEventsForDate(selectedDate);
            }
        }
    }

    // Navigation functions
    function goToPrevMonth() {
        currentMonth--;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        renderCalendar();
    }

    function goToNextMonth() {
        currentMonth++;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }
        renderCalendar();
    }

    function goToPrevYear() {
        currentYear--;
        renderCalendar();
    }

    function goToNextYear() {
        currentYear++;
        renderCalendar();
    }

    function goToToday() {
        const today = new Date();
        currentMonth = today.getMonth();
        currentYear = today.getFullYear();
        selectedDate = today;
        renderCalendar();

        // Highlight today and show its events
        const todayCell = document.querySelector('.calendar-day.today');
        if (todayCell) {
            // Remove 'selected' class from previously selected day
            const previousSelected = document.querySelector('.calendar-day.selected');
            if (previousSelected) {
                previousSelected.classList.remove('selected');
            }

            // Add 'selected' class to today
            todayCell.classList.add('selected');

            // Show events for today
            showEventsForDate(today);
        }
    }

    // Helper functions
    function formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    function generateEventId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
    }

    function lightenColor(color, factor) {
        // Convert hex to RGB
        let r, g, b;
        if (color.startsWith('#')) {
            r = parseInt(color.slice(1, 3), 16);
            g = parseInt(color.slice(3, 5), 16);
            b = parseInt(color.slice(5, 7), 16);
        } else {
            return color; // If not hex, return as is
        }

        // Lighten by interpolating with white
        r = Math.round(r + (255 - r) * factor);
        g = Math.round(g + (255 - g) * factor);
        b = Math.round(b + (255 - b) * factor);

        // Convert back to hex
        return `rgba(${r}, ${g}, ${b}, 0.3)`;
    }

    // LocalStorage functions
    function saveEvents() {
        localStorage.setItem('calendarEvents', JSON.stringify(events));
    }

    function loadEvents() {
        const storedEvents = localStorage.getItem('calendarEvents');
        if (storedEvents) {
            return JSON.parse(storedEvents);
        }
        return [];
    }

    // Add some example events if none exist
    function addExampleEvents() {
        if (events.length === 0) {
            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(today.getDate() + 1);

            const nextWeek = new Date(today);
            nextWeek.setDate(today.getDate() + 7);

            events = [
                {
                    id: 'example1',
                    title: 'Team Meeting',
                    date: formatDate(today),
                    startTime: '09:00',
                    endTime: '10:30',
                    color: '#4285F4',
                    description: 'Weekly team sync',
                    location: 'Conference Room A',
                    allDay: false
                },
                {
                    id: 'example2',
                    title: 'Lunch with Sarah',
                    date: formatDate(today),
                    startTime: '12:30',
                    endTime: '13:30',
                    color: '#34A853',
                    description: 'Discuss the new project',
                    location: 'Cafe Bistro',
                    allDay: false
                },
                {
                    id: 'example3',
                    title: 'Project Deadline',
                    date: formatDate(tomorrow),
                    color: '#EA4335',
                    description: 'Submit final project deliverables',
                    allDay: true
                },
                {
                    id: 'example4',
                    title: 'Conference',
                    date: formatDate(nextWeek),
                    color: '#FBBC05',
                    description: 'Annual industry conference',
                    location: 'Convention Center',
                    allDay: true
                }
            ];

            saveEvents();
        }
    }

    // Call to add example events if needed
    addExampleEvents();
});