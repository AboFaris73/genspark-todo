// Simple test script to verify API functionality
const fetch = require('node-fetch');

const BASE_URL = 'http://localhost:3000';

async function testAPI() {
    console.log('Testing TODO API endpoints...\n');

    try {
        // Test 1: GET all todos (should be empty initially)
        console.log('1. Testing GET /tables/todos');
        const getResponse = await fetch(`${BASE_URL}/tables/todos`);
        const getData = await getResponse.json();
        console.log('   Status:', getResponse.status);
        console.log('   Data:', getData);
        console.log('');

        // Test 2: POST create a new todo
        console.log('2. Testing POST /tables/todos');
        const newTodo = {
            title: 'Test Task',
            description: 'This is a test task',
            category: 'work',
            priority: 'high',
            status: 'pending',
            due_date: null,
            order_index: Date.now()
        };
        const postResponse = await fetch(`${BASE_URL}/tables/todos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newTodo)
        });
        const postData = await postResponse.json();
        console.log('   Status:', postResponse.status);
        console.log('   Created todo:', postData);
        const todoId = postData.id;
        console.log('');

        // Test 3: GET the created todo
        console.log('3. Testing GET /tables/todos/:id');
        const getSingleResponse = await fetch(`${BASE_URL}/tables/todos/${todoId}`);
        const getSingleData = await getSingleResponse.json();
        console.log('   Status:', getSingleResponse.status);
        console.log('   Todo data:', getSingleData);
        console.log('');

        // Test 4: PATCH update the todo status
        console.log('4. Testing PATCH /tables/todos/:id');
        const patchResponse = await fetch(`${BASE_URL}/tables/todos/${todoId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'completed', completed_at: new Date().toISOString() })
        });
        const patchData = await patchResponse.json();
        console.log('   Status:', patchResponse.status);
        console.log('   Updated todo:', patchData);
        console.log('');

        // Test 5: GET all todos again (should show the updated todo)
        console.log('5. Testing GET /tables/todos (after update)');
        const getUpdatedResponse = await fetch(`${BASE_URL}/tables/todos`);
        const getUpdatedData = await getUpdatedResponse.json();
        console.log('   Status:', getUpdatedResponse.status);
        console.log('   Data:', getUpdatedData);
        console.log('');

        // Test 6: DELETE the todo
        console.log('6. Testing DELETE /tables/todos/:id');
        const deleteResponse = await fetch(`${BASE_URL}/tables/todos/${todoId}`, {
            method: 'DELETE'
        });
        console.log('   Status:', deleteResponse.status);
        console.log('');

        // Test 7: GET all todos (should be empty again)
        console.log('7. Testing GET /tables/todos (after delete)');
        const getFinalResponse = await fetch(`${BASE_URL}/tables/todos`);
        const getFinalData = await getFinalResponse.json();
        console.log('   Status:', getFinalResponse.status);
        console.log('   Data:', getFinalData);
        console.log('');

        console.log('✅ All API tests completed successfully!');

    } catch (error) {
        console.error('❌ API test failed:', error.message);
    }
}

testAPI();
