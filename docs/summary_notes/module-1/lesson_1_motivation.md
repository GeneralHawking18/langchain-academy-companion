# Note

1. Bài nói về mức độ tự động hoá của agent
    - Bình thườnng thì sẽ có một flow kiểu như không dùng LLM khi nào, sẽ có các bước được defined từ trước. Theo chuỗi tuần từ thì là chain. Các chain được invoke thì sẽ chạy đi chạy lại hầu hết là giống nhau. Thì đó không hẳn là agent
    - Agent thực sự là một flow có thể cho nó tự quyết đinh bước tiếp theo là gì. Mõi lần chạy lại có thể không giống nhau, sẽ tự quyết định step phụ thuộc vào môi trường, bài toán input đầu vào cụ thể, ...
        - Có agent có thể tự xác định các bước từ đầu đến cuối.
        - Có agent được sử dụng làm router để xác đinh tiếp theo nên theo bước 1 hay 2.


    - Nhưng bây giờ có thể dùng LLM để quyết định control flow xem step 2.a hay chọn step2.b làm step 2 chính thức (Đây chính là router). 
    ```mermaid 
    graph LR
        Step_1 --> LLM_Router
        LLM_Router --> Step_2a
        LLM_Router --> Step_2b
    ```

1. Ở flow thì thường step là một node, là một retriver(vector store, ...) còn edge là cách bạn kết nối giữa các node(step).

1. Langraph cho phép mình có thể cân bằng giữa Application reality và Agent's level of control. Kiểu như cung cấp cho mình một số các công cụ để tuỳ chỉnh workflow theo ý muốn của mình, vd: HITL, .. cụ thể là những core abstraction nào thì sẽ học ở chương sau.

1. Langgraph Studio bước đầu là một công cụ để debug agent.

