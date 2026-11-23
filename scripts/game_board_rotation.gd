class_name GameBoardRotation
extends Node

# Cosmetic quarter-turn after the module has applied its final view orientation.
# The fitted rectangle stays still; individual pieces remain upright.
signal settled
var surface: Control
var upright: Array = []
var lettering: Array = []
var busy := false
var tween: Tween
var rest_position := Vector2.ZERO
var rest_pivot := Vector2.ZERO
var rest_scale := Vector2.ONE
var rest_rotation := 0.0
var piece_poses: Array = []
var ink_alpha: Array = []


func configure(board: Control, pieces: Array = [], labels: Array = []) -> void:
	finish()
	surface = board
	upright = pieces
	lettering = labels
	surface.resized.connect(func() -> void:
		var was_busy := busy
		finish()
		if was_busy: settled.emit()
	)


func play(reduced_motion: bool) -> void:
	finish()
	if reduced_motion or not is_instance_valid(surface): return
	rest_position = surface.position
	rest_pivot = surface.pivot_offset
	rest_scale = surface.scale
	rest_rotation = surface.rotation
	piece_poses = upright.map(func(piece: Control) -> Dictionary: return {"pivot":piece.pivot_offset, "rotation":piece.rotation})
	ink_alpha = lettering.map(func(label: CanvasItem) -> float: return label.modulate.a)
	busy = true
	surface.pivot_offset = surface.size / 2
	# A zoomed map uses a corner pivot. Compensate once, then restore it on finish.
	var delta := surface.pivot_offset - rest_pivot
	if rest_scale != Vector2.ONE or not is_zero_approx(rest_rotation):
		surface.position = rest_position + (delta * rest_scale).rotated(rest_rotation) - delta
	_pose(-PI / 2)
	tween = create_tween()
	tween.tween_method(_pose, -PI / 2, 0.0, .48).set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	tween.finished.connect(func() -> void:
		finish()
		settled.emit()
	)


func _pose(angle: float) -> void:
	surface.rotation = rest_rotation + angle
	# Keep the turning corners inside the same fitted square.
	surface.scale = rest_scale / (absf(cos(angle)) + absf(sin(angle)))
	for index in upright.size():
		var piece: Control = upright[index]
		if is_instance_valid(piece):
			piece.pivot_offset = piece.size / 2
			piece.rotation = piece_poses[index].rotation - angle
	for index in lettering.size():
		if is_instance_valid(lettering[index]): lettering[index].modulate.a = ink_alpha[index] * pow(1 - absf(angle) / (PI / 2), 6)


func finish() -> void:
	if tween != null and tween.is_valid(): tween.kill()
	tween = null
	if busy and is_instance_valid(surface):
		surface.rotation = rest_rotation
		surface.scale = rest_scale
		surface.pivot_offset = rest_pivot
		if rest_scale != Vector2.ONE or not is_zero_approx(rest_rotation): surface.position = rest_position
		for index in upright.size():
			if is_instance_valid(upright[index]):
				upright[index].rotation = piece_poses[index].rotation
				upright[index].pivot_offset = piece_poses[index].pivot
		for index in lettering.size():
			if is_instance_valid(lettering[index]): lettering[index].modulate.a = ink_alpha[index]
	busy = false


func _exit_tree() -> void:
	finish()
