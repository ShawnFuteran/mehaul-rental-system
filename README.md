# mehaul-rental-system

## Requirements:
- Java 25.0.5.0.3 or newer
- MySQL 8.0.46 or newer
- A browser that can run JS and HTML

## Setup Instructions
Start up the SQL server if you dont have it running. <br>
Go to "...\CP317-Group-41\Backend\MySQL\TestData" and run CompileFile.sql and then TestData.sql

Next open file exploer and head to "...\CP317-Group-41\Backend\demo\src\main\resources" and place the secrets.properties file there. <br>
Change the 123456 in the secrets.properties file to the password of your SQL server

DO NOT TOUCH THE spring.mail.password LINE. THIS WILL BREAK SOME FUNCTIONALITY OF THE PROGRAM

Open the editor of your choice (vscode is what this was made on) <br>
Go to "...\CP317-Group-41\Backend\demo\src\main\java\com\mehaul\demo" and run App.java

Once java is running you should see "Database Connection: Successful" in the terminal

Open file explorer and go to "...\CP317-Group-41" and run MeHAUL.html
Then your good to go.
