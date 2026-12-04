public class Demo {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
        System.out.println("Welcome to Java");

        // print without a new line
        System.out.print("Name: ");
        System.out.println("Pc");

        // formatted print
        int age = 20;
        double score = 85.5;
        System.out.printf("Age: %d, Score: %.1f%n", age, score);
    }
}