export function BadProps() {
  return (
    <div className="order-1">
      <Button variant="primary" size="md">
        Request booking
      </Button>
      <Button variant="primary" size="xs">
        Too small
      </Button>
      <Button variant="danger" tone="positive">
        Conflicting tone
      </Button>
      <Input hideLabel />
      <Input hideLabel={true} />
    </div>
  );
}
