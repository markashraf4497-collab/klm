# CareDental project - updated copy

## Main updates

- Fixed the service cards so the images have the same size and do not stretch.
- Set a clear size for the main Home image and the clinic gallery images.
- Added separate classes for the navbar items and links.
- Added the missing HTML Canvas element in the Home hero. The existing JavaScript now draws the animated heartbeat line on it.
- Replaced the old prompt search with a search field. The Search button and Enter key both search dentists by name.
- Kept the specialty filter working with the search field.
- Organized the booking flow: choose a department, choose a dentist, choose a date and time, then enter patient details.
- The booking form accepts Arabic and English names and checks the phone number, date, time, dentist's available days, and clinic opening hours.
- The server checks whether the selected dentist already has a booking at the same date and time.
- Fixed the appointments list so it can show the dentist, room, and specialty details.

## Run the project

1. Install Node.js and MySQL.
2. Open the project folder in the terminal.
3. Run `npm install`.
4. Create the database by importing `database.sql` into MySQL.
5. Check the database settings in `config/db.js`.
6. Run `npm start`.
7. Open `http://localhost:3000`.

## Important database note

The project has sample data as a fallback when MySQL is not connected. In fallback mode, new bookings are kept in memory and will be lost when the server stops. To keep bookings permanently, configure MySQL and import `database.sql`.

## Testing note

The JavaScript files passed Node.js syntax checks. The API was also tested with the project's sample-data fallback: departments and dentists loaded, a valid booking was created, a duplicate booking was rejected, invalid phone numbers were rejected, unavailable days were rejected, and the appointments list returned its data.

The live MySQL connection still needs to be tested on the computer where the database is installed.
