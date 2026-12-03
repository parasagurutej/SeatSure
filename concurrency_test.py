
import asyncio
import getpass
import httpx

BASE_URL = "http://127.0.0.1:8000"
EVENT_ID = 2
NUMBER_OF_REQUESTS = 10


async def main():
    email = input("Enter your registered email: ")
    password = getpass.getpass("Enter your password: ")

    async with httpx.AsyncClient(base_url=BASE_URL, timeout=30) as client:

        # Login
        login_response = await client.post(
            "/auth/login",
            data={
                "username": email,
                "password": password
            }
        )

        if login_response.status_code != 200:
            print("Login failed:", login_response.text)
            return

        token = login_response.json()["access_token"]

        headers = {
            "Authorization": f"Bearer {token}"
        }

        print("\nSending 10 simultaneous booking requests...\n")

        async def create_hold(request_number):
            response = await client.post(
                f"/events/{EVENT_ID}/holds",
                json={"quantity": 1},
                headers=headers
            )

            try:
                result = response.json()
            except ValueError:
                result = {"detail": response.text}

            print(
                f"Request {request_number}: "
                f"HTTP {response.status_code} - {result}"
            )

            return response.status_code

        results = await asyncio.gather(
            *[
                create_hold(i)
                for i in range(1, NUMBER_OF_REQUESTS + 1)
            ]
        )

        successful = results.count(201)
        rejected = results.count(409)

        event_response = await client.get(
            f"/events/{EVENT_ID}"
        )

        event = event_response.json()

        print("\n========== TEST SUMMARY ==========")
        print("Total requests:", NUMBER_OF_REQUESTS)
        print("Successful holds:", successful)
        print("Rejected requests:", rejected)
        print("Event capacity:", event["capacity"])
        print("Reserved seats:", event["reserved_seats"])

        if (
            successful == 2
            and rejected == 8
            and event["reserved_seats"] == 2
        ):
            print("\nPASS: Concurrent booking test successful!")
        else:
            print("\nCHECK: Results differ from expected values.")


if __name__ == "__main__":
    asyncio.run(main())
